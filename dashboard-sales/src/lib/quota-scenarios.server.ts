import {supabaseAdmin} from '@/integrations/supabase/client.server';
import {buildQuotaScenario,withScenarioNameOverride,type QuotaScenario,type ScenarioRequest,type ScenarioNameChange} from './quota-scenarios';
// Server-only immutable snapshots. The authenticated user is never supplied by the client.
const table=()=>supabaseAdmin.from('quota_scenarios' as never);
type StoredScenario={payload:QuotaScenario;name_override:string|null;deleted_at:string|null};
const readSnapshot=(row:Pick<StoredScenario,'payload'|'name_override'>)=>withScenarioNameOverride(row.payload,row.name_override);
export async function listScenarios(userId:string):Promise<QuotaScenario[]> {
 const result:QuotaScenario[]=[];
 for(let start=0;;start+=200){
  const {data,error}=await table().select('payload,name_override').eq('user_id',userId).is('deleted_at',null).order('created_at',{ascending:false}).order('id').range(start,start+199);
  if(error)throw Error('No se pudo leer el historial de escenarios.');
  const rows=data as unknown as Pick<StoredScenario,'payload'|'name_override'>[];result.push(...rows.map(readSnapshot));if(rows.length<200)return result;
 }
}
export async function removeScenario(userId:string,id:string):Promise<void> {
 const {error}=await table().update({deleted_at:new Date().toISOString()} as never).eq('user_id',userId).eq('id',id).is('deleted_at',null);
 if(error)throw Error('No se pudo eliminar el escenario.');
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
