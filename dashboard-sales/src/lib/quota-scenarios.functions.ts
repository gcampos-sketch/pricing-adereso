import { createServerFn } from '@tanstack/react-start';
import { requireMfa } from './require-mfa';
import { normalizeScenarioName,validateScenarioTiming,type ScenarioRequest,type QuotaScenario,type ScenarioNameChange,type QuotaScenarioHistory } from './quota-scenarios';
const scenarioIdPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const listQuotaScenarios=createServerFn({method:'GET'}).middleware([requireMfa]).handler(async({context}):Promise<QuotaScenarioHistory>=>{
 const {listScenarios}=await import('./quota-scenarios.server');
 return listScenarios(context.userId, String(context.claims.email ?? ''));
});
export const saveQuotaScenario=createServerFn({method:'POST'}).middleware([requireMfa]).inputValidator((input:ScenarioRequest)=>{
 if(!input||typeof input.requestId!=='string'||!scenarioIdPattern.test(input.requestId)||!Array.isArray(input.ids)||input.ids.length<1||input.ids.length>500||input.ids.some(id=>typeof id!=='string'||!/^\d+$/.test(id))||new Set(input.ids).size!==input.ids.length)throw Error('Selección inválida');
 if(!input.expected||![input.expected.target,input.expected.baseline,input.expected.quota].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0))throw Error('Valores de proyección inválidos');
 const s=input.scope;
 if(!s||!['all','AE','KAM'].includes(s.role)||!['all','inbound','outbound','upsell','crossSell'].includes(s.type)||!['close','stage6'].includes(s.basis)||!Array.isArray(s.periods)||!s.periods.length||s.periods.length>4||new Set(s.periods).size!==s.periods.length||new Set(s.periods.map(p=>p.slice(0,4))).size!==1||s.periods.some(p=>!/^20\d{2}-Q[1-4]$/.test(p))||! /^(team|\d+)$/.test(s.owner))throw Error('Filtros inválidos');
 validateScenarioTiming(input);
 return {...input,name:normalizeScenarioName(input.name)};
}).handler(async({context,data}):Promise<QuotaScenario|null>=>{
 const {saveScenario}=await import('./quota-scenarios.server');return saveScenario(context.userId,data);
});

export const removeQuotaScenario=createServerFn({method:'POST'}).middleware([requireMfa]).inputValidator((input:{id:string})=>{
 if(typeof input?.id!=='string'||!scenarioIdPattern.test(input.id))throw Error('Escenario inválido.');
 return {id:input.id};
}).handler(async({context,data})=>{
 const {removeScenario}=await import('./quota-scenarios.server');
 await removeScenario(context.userId,data.id);
 return {id:data.id};
});

export const renameQuotaScenario=createServerFn({method:'POST'}).middleware([requireMfa]).inputValidator((input:ScenarioNameChange)=>{
 if(typeof input?.id!=='string'||!scenarioIdPattern.test(input.id))throw Error('Escenario inválido.');
 if(typeof input.name!=='string')throw Error('El nombre debe ser texto.');
 return {id:input.id,name:normalizeScenarioName(input.name)??''};
}).handler(async({context,data}):Promise<ScenarioNameChange>=>{
 const {renameScenario}=await import('./quota-scenarios.server');
 return renameScenario(context.userId,data);
});
