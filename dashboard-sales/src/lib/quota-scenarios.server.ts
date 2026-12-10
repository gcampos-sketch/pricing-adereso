import {supabaseAdmin} from '@/integrations/supabase/client.server';
import {gateway, type OwnerRecord} from './hubspot.server';
import {buildQuotaScenario,withScenarioNameOverride,type QuotaScenario,type ScenarioRequest,type ScenarioNameChange,type QuotaScenarioHistory} from './quota-scenarios';
import {corroboratedOwner} from './sales-notifications';
// Server-only immutable snapshots. The authenticated user is never supplied by the client.
const table=()=>supabaseAdmin.from('quota_scenarios' as never);
type StoredScenario={payload:QuotaScenario;name_override:string|null;deleted_at:string|null};
const readSnapshot=(row:Pick<StoredScenario,'payload'|'name_override'>)=>withScenarioNameOverride(row.payload,row.name_override);
async function scenarioOwnerId(email: string): Promise<string | null> {
 const normalized = email.trim().toLowerCase();
 const params = new URLSearchParams({email: normalized, archived: 'false', limit: '2'});
 const page = await gateway<{
  results: (OwnerRecord & {archived?: boolean})[];
  paging?: {next?: {after?: string}};
 }>(`/crm/v3/owners?${params}`);
 // An incomplete or ambiguous CRM match cannot grant shared access.
 return page.paging?.next ? null : corroboratedOwner(normalized, page.results);
}

export async function listScenarios(userId: string, email: string): Promise<QuotaScenarioHistory> {
 const identity = await scenarioOwnerId(email).then(
  ownerId => ({ownerId, sharingUnavailable: false}),
  () => ({ownerId: null, sharingUnavailable: true}),
 );
 const {ownerId, sharingUnavailable} = identity;
 const entries: QuotaScenarioHistory['entries'] = [];
 for(let start=0;;start+=200){
  const query = table().select('payload,name_override,user_id').is('deleted_at', null)
   .order('created_at', {ascending: false}).order('id').range(start, start + 199);
  // Read the saved scope, including legacy snapshots, with the creator and verified owner IDs only.
  const {data, error} = await (ownerId
   ? query.or(`user_id.eq.${userId},payload->scope->>owner.eq.${ownerId}`)
   : query.eq('user_id', userId));
  if(error)throw Error('No se pudo leer el historial de escenarios.');
  const rows = data as unknown as (Pick<StoredScenario, 'payload' | 'name_override'> & {user_id: string})[];
  entries.push(...rows.map(row => ({scenario: readSnapshot(row), canEdit: row.user_id === userId})));
  if(rows.length<200)return {entries, sharingUnavailable};
 }
}
export async function removeScenario(userId:string,id:string):Promise<void> {
 const {data,error}=await table().update({deleted_at:new Date().toISOString()} as never)
  .eq('user_id',userId).eq('id',id).is('deleted_at',null).select('id').maybeSingle();
 if(error)throw Error('No se pudo eliminar el escenario.');
 if(!data)throw Error('El escenario ya no está disponible para eliminar.');
}

export async function renameScenario(userId:string,change:ScenarioNameChange):Promise<ScenarioNameChange> {
 const {data,error}=await table().update({name_override:change.name} as never)
  .eq('user_id',userId).eq('id',change.id).is('deleted_at',null).select('id,name_override').maybeSingle();
 if(error)throw Error('No se pudo cambiar el nombre. Reintenta.');
 if(!data)throw Error('El escenario ya no está disponible.');
 const row=data as unknown as {id:string;name_override:string};
 return {id:row.id,name:row.name_override};
}

const savedSnapshot=(row:StoredScenario):QuotaScenario|null=>row.deleted_at ? null : readSnapshot(row);
export async function saveScenario(userId:string,input:ScenarioRequest):Promise<QuotaScenario|null> {
 const {data:existing,error:readError}=await table().select('payload,name_override,deleted_at').eq('user_id',userId).eq('id',input.requestId).maybeSingle();
 if(readError)throw Error('No se pudo comprobar el guardado.');
 if(existing)return savedSnapshot(existing as unknown as StoredScenario);
 const {readPulseReport}=await import('./pulse-loader.server');
 const report=await readPulseReport(false,input.scope.role==='all'?undefined:input.scope.role);
 const snapshot=buildQuotaScenario(report,input,new Date().toISOString());
 const {data,error}=await table().insert({id:snapshot.id,user_id:userId,payload:snapshot} as never).select('payload').single();
 if(error){
  if(error.code==='23505'){const {data:retry}=await table().select('payload,name_override,deleted_at').eq('user_id',userId).eq('id',snapshot.id).maybeSingle();if(retry)return savedSnapshot(retry as unknown as StoredScenario);}
  throw Error('No se pudo guardar el escenario. Puedes reintentar sin duplicarlo.');
 }
 return (data as unknown as {payload:QuotaScenario}).payload;
}
