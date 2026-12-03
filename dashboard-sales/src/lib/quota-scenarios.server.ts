import {supabaseAdmin} from '@/integrations/supabase/client.server';
import {buildQuotaScenario,type QuotaScenario,type ScenarioRequest} from './quota-scenarios';
// Server-only immutable snapshots. The authenticated user is never supplied by the client.
const table=()=>supabaseAdmin.from('quota_scenarios' as never);
export async function listScenarios(userId:string):Promise<QuotaScenario[]> {
 const result:QuotaScenario[]=[];
 for(let start=0;;start+=200){
  const {data,error}=await table().select('payload').eq('user_id',userId).is('deleted_at',null).order('created_at',{ascending:false}).order('id').range(start,start+199);
  if(error)throw Error('No se pudo leer el historial de escenarios.');
  const rows=data as unknown as {payload:QuotaScenario}[];result.push(...rows.map(r=>r.payload));if(rows.length<200)return result;
 }
}
export async function removeScenario(userId:string,id:string):Promise<void> {
 const {error}=await table().update({deleted_at:new Date().toISOString()} as never).eq('user_id',userId).eq('id',id).is('deleted_at',null);
 if(error)throw Error('No se pudo eliminar el escenario.');
}

type StoredScenario={payload:QuotaScenario;deleted_at:string|null};
const savedSnapshot=(row:StoredScenario):QuotaScenario|null=>row.deleted_at ? null : row.payload;
export async function saveScenario(userId:string,input:ScenarioRequest):Promise<QuotaScenario|null> {
 const {data:existing,error:readError}=await table().select('payload,deleted_at').eq('user_id',userId).eq('id',input.requestId).maybeSingle();
 if(readError)throw Error('No se pudo comprobar el guardado.');
 if(existing)return savedSnapshot(existing as unknown as StoredScenario);
 const {readPulseReport}=await import('./pulse-loader.server');
 const report=await readPulseReport(false,input.scope.role==='all'?undefined:input.scope.role);
 const snapshot=buildQuotaScenario(report,input,new Date().toISOString());
 const {data,error}=await table().insert({id:snapshot.id,user_id:userId,payload:snapshot} as never).select('payload').single();
 if(error){
  if(error.code==='23505'){const {data:retry}=await table().select('payload,deleted_at').eq('user_id',userId).eq('id',snapshot.id).maybeSingle();if(retry)return savedSnapshot(retry as unknown as StoredScenario);}
  throw Error('No se pudo guardar el escenario. Puedes reintentar sin duplicarlo.');
 }
 return (data as unknown as {payload:QuotaScenario}).payload;
}
