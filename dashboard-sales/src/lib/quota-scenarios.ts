import type { DealDTO, PulseReport } from './pulse-types';
import { quotaStats, periodOfDate } from './quota-eligibility';
import { CUSTOMER_WON_STAGES } from './customer-accounts';
import { TASK_OPEN_STAGES, taskBusinessDay } from './overdue-tasks';
import { roleOfOwner } from './owner-roles';
import { closeMonthKey, currentMonthKey } from './deal-month-summary';
import { calendarDate } from './service-overview';
import { stage6AttributionDates, wonByStage6Entry } from './won-result-period';
export type ScenarioScope = {owner:string;role:'all'|'AE'|'KAM';type:string;periods:string[];basis:'close'|'stage6'};
export type ScenarioRequest = {requestId:string;scope:ScenarioScope;ids:string[];name?:string|undefined;simulationMonth?:string|undefined;simulationQuarter?:string|undefined;expected:{target:number;baseline:number;quota:number}};
export type QuotaScenario = {version:"quota-scenario/v1";id:string;createdAt:string;reportAt:string;name?:string|undefined;scope:ScenarioScope;ownerName:string;quota:number;baseline:number;target:number;contribution:number;simulationMonth?:string|undefined;simulationQuarter?:string|undefined;deals:(Pick<DealDTO,'id'|'name'|'url'|'ownerId'|'amountValue'|'otfValue'|'closeDateValue'>&{productToHire?:DealDTO["productToHire"];simulatedCloseMonth?:string|undefined;simulatedCloseQuarter?:string|undefined})[]};
export type QuotaScenarioHistory = {
 entries: {scenario: QuotaScenario; canEdit: boolean}[];
 sharingUnavailable: boolean;
};

export const SCENARIO_NAME_MAX_LENGTH = 80;
export type ScenarioNameChange = { id: string; name: string };

export function withScenarioNameOverride(scenario: QuotaScenario, name: string | null): QuotaScenario {
 return name === null ? scenario : {...scenario, name:name || undefined};
}

export function normalizeScenarioName(value: unknown): string | undefined {
 if(value === undefined) return undefined;
 if(typeof value !== 'string') throw Error('El nombre debe ser texto.');
 const name = value.trim();
 if(name.length > SCENARIO_NAME_MAX_LENGTH) throw Error(`El nombre puede tener hasta ${SCENARIO_NAME_MAX_LENGTH} caracteres.`);
 return name || undefined;
}
export function scenarioTitle(scenario: Pick<QuotaScenario,'name'|'createdAt'>): string {
 const month = new Date(scenario.createdAt).toLocaleDateString('es-CL', {month:'long',year:'numeric',timeZone:'America/Coyhaique'});
 return scenario.name || `Escenario · ${month}`;
}
/** Month precision only: do not invent a day or overwrite the native HubSpot close date. */
export function scenarioMonths(periods:string[]) {
 return [...new Set(periods.flatMap(p=>{const match=/^(20\d{2})-Q([1-4])$/.exec(p);return match?Array.from({length:3},(_,i)=>`${match[1]}-${String((Number(match[2])-1)*3+i+1).padStart(2,'0')}`):[];}))].sort();
}
export function suggestedScenarioMonth(periods:string[],deals:Pick<DealDTO,'closeDateValue'>[],now=new Date()) {
 const months=scenarioMonths(periods),native=[...new Set(deals.map(d=>d.closeDateValue?.slice(0,7)).filter(m=>months.includes(m)))];
 const current=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
 return native.length===1?native[0]!:months.includes(current)?current:months[0]??'';
}
export const scenarioMonthLabel=(month:string)=>new Date(`${month}-01T12:00:00Z`).toLocaleDateString('es-CL',{month:'long',year:'numeric',timeZone:'UTC'});
export const scenarioQuarterLabel=(quarter:string)=>quarter.replace(/^(20\d{2})-Q([1-4])$/, 'Q$2 $1');
export const scenarioTimingLabel=(timing:{simulationMonth?:string|undefined;simulationQuarter?:string|undefined})=>timing.simulationQuarter?scenarioQuarterLabel(timing.simulationQuarter):timing.simulationMonth?scenarioMonthLabel(timing.simulationMonth):null;
function scenarioDeadlineMonth(saved: QuotaScenario): string | null {
 if(saved.simulationQuarter) return scenarioMonths([saved.simulationQuarter]).at(-1) ?? null;
 return saved.simulationMonth && /^20\d{2}-(0[1-9]|1[0-2])$/.test(saved.simulationMonth)
  ? saved.simulationMonth
  : null;
}
export function validateScenarioTiming(input:Pick<ScenarioRequest,'scope'|'simulationMonth'|'simulationQuarter'>) {
 const {simulationMonth:month,simulationQuarter:quarter,scope}=input;
 if(month!==undefined&&quarter!==undefined)throw Error('Elige mes o trimestre, no ambos.');
 if(quarter!==undefined){if(typeof quarter!=='string'||!/^20\d{2}-Q[1-4]$/.test(quarter)||!scope.periods.includes(quarter))throw Error('Elige un trimestre dentro del filtro principal.');}
 else if(typeof month!=='string'||!scenarioMonths(scope.periods).includes(month))throw Error('Elige un mes de cierre simulado dentro del período del filtro principal.');
}
const typeNames:Record<string,string>={inbound:'Inbound',outbound:'Outbound',upsell:'Upsell',crossSell:'Cross sell'};
export const scenarioScopeMatches=(d:DealDTO,s:ScenarioScope)=>(s.owner==='team'||d.ownerId===s.owner)&&(s.role==='all'||roleOfOwner(d.ownerId)===s.role)&&(s.type==='all'||d.segment===typeNames[s.type]);
export function scenarioWins(report:PulseReport,scope:ScenarioScope,throughDate?:string) {
 const journeys=report.stageJourneys??[];
 const rows=scope.basis==='stage6'?wonByStage6Entry(journeys,scope.periods):scope.periods.flatMap(p=>report.periods.data[p]?.team.wonDeals??[]);
 const entryDates=throughDate && scope.basis==='stage6' ? stage6AttributionDates(journeys) : null;
 return quotaStats(rows.filter(deal=>{
  if(!scenarioScopeMatches(deal,scope))return false;
  if(!throughDate)return true;
  const date=entryDates ? entryDates[deal.id] : closeMonthKey(deal.closeDateValue) && calendarDate(deal.closeDateValue);
  return !!date && date<=throughDate;
 }));
}
export function buildQuotaScenario(report:PulseReport,input:ScenarioRequest,createdAt:string):QuotaScenario {
 const scope=input.scope;
 validateScenarioTiming(input);
 const name=normalizeScenarioName(input.name);
 const all=[...new Map((report.stageJourneys??[]).map(r=>[r.deal.id,r.deal])).values()];
 const chosen=all.filter(d=>input.ids.includes(d.id)&&scenarioScopeMatches(d,scope)&&TASK_OPEN_STAGES[d.stageId]&&scope.periods.includes(periodOfDate(d.closeDateValue)));
 const eligible=quotaStats(chosen).eligible;
 if(eligible.length!==input.ids.length)throw Error('La selección cambió o contiene negocios que no suman a la cuota. Revisa y vuelve a guardar.');
 const won=scenarioWins(report,scope);
 const quota=scope.periods.reduce((sum,p)=>sum+Object.entries(report.periods.quotas[p]??{}).filter(([id])=>(scope.owner==='team'||scope.owner===id)&&(scope.role==='all'||roleOfOwner(id)===scope.role)).reduce((n,[,value])=>n+value,0),0);
 const contribution=eligible.reduce((n,d)=>n+d.amountValue+(d.otfValue||0)/12,0),baseline=won.wonAmount+won.wonOtf/12;
 if(Math.abs(input.expected.target-(baseline+contribution))>0.01||Math.abs(input.expected.baseline-baseline)>0.01||Math.abs(input.expected.quota-quota)>0.01)throw Error("El informe cambió desde que abriste el escenario. Actualiza el dashboard y revisa los valores antes de guardar.");
 return {version:"quota-scenario/v1",id:input.requestId,createdAt,reportAt:report.generatedAt,name,scope,ownerName:scope.owner==='team'?'Equipo':report.periods.owners[scope.owner]??'Comercial',quota,baseline,contribution,target:baseline+contribution,simulationMonth:input.simulationMonth,simulationQuarter:input.simulationQuarter,deals:eligible.map(({id,name,url,ownerId,amountValue,otfValue,closeDateValue,productToHire})=>({id,name,url,ownerId,amountValue,otfValue,closeDateValue,productToHire,simulatedCloseMonth:input.simulationMonth,simulatedCloseQuarter:input.simulationQuarter}))};
}
export function compareQuotaScenario(saved:QuotaScenario,report:PulseReport,now=Date.now()) {
 const available=saved.scope.basis==='close'?saved.scope.periods.every(p=>Boolean(report.periods.data[p])):Array.isArray(report.stageJourneys);
 const deadlineMonth=scenarioDeadlineMonth(saved);
 const finished=deadlineMonth!==null && deadlineMonth<currentMonthKey(now);
 const reportTime=Date.parse(report.generatedAt);
 const awaitingCloseReport=finished && (!Number.isFinite(reportTime) || currentMonthKey(reportTime)<=deadlineMonth);
 const readDay=taskBusinessDay(Number.isFinite(reportTime)?Math.min(now,reportTime):now);
 const throughDate=deadlineMonth && deadlineMonth<readDay.slice(0,7)
  ? new Date(Date.UTC(Number(deadlineMonth.slice(0,4)),Number(deadlineMonth.slice(5)),0)).toISOString().slice(0,10)
  : readDay;
 const won=scenarioWins(report,saved.scope,throughDate),actual=won.wonAmount+won.wonOtf/12;
 const wins=new Set(won.eligible.map(d=>d.id));
 const current=new Map((report.stageJourneys??[]).map(r=>[r.deal.id,r.deal]));
 const rows=saved.deals.map(d=>{const live=current.get(d.id);const planned=d.simulatedCloseMonth??saved.simulationMonth,plannedQuarter=d.simulatedCloseQuarter??saved.simulationQuarter;const actualCloseMonth=live&&CUSTOMER_WON_STAGES.has(live.stageId)&&/^\d{4}-\d{2}-\d{2}/.test(live.closeDateValue)?live.closeDateValue.slice(0,7):null;const closedInPlannedPeriod=actualCloseMonth?(plannedQuarter?periodOfDate(`${actualCloseMonth}-01`)===plannedQuarter:planned?planned===actualCloseMonth:null):null;return {...d,productToHire:d.productToHire === undefined ? live?.productToHire : d.productToHire,actualCloseMonth,closedInPlannedPeriod,closedInPlannedMonth:planned&&actualCloseMonth?planned===actualCloseMonth:null,status:!available?'Sin cobertura del período':wins.has(d.id)?'Ganado en el período':!live?'Sin dato actual':CUSTOMER_WON_STAGES.has(live.stageId)?'Ganado fuera del criterio':TASK_OPEN_STAGES[live.stageId]?'Sigue abierto':live.stageId==='171385869'?'Perdido':'Fuera del pipeline activo'};});
 return {available,deadlineMonth,finished,awaitingCloseReport,closedInPlannedPeriod:rows.filter(d=>d.closedInPlannedPeriod===true).length,closedInPlannedMonth:rows.filter(d=>d.closedInPlannedMonth===true).length,actual,delta:Math.round((actual-saved.target)*100)/100,completion:saved.target>0?actual/saved.target:null,attainment:saved.quota>0?actual/saved.quota*100:null,rows,won:rows.filter(d=>d.status==='Ganado en el período').length};
}
