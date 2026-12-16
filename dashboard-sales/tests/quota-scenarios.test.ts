import {test,expect} from 'bun:test';
import {buildQuotaScenario,compareQuotaScenario,scenarioMonths,scenarioTitle,suggestedScenarioMonth,withScenarioNameOverride,type ScenarioRequest} from '../src/lib/quota-scenarios';
import {dealSelectionTotal} from '../src/lib/deal-selection-total';
import type {DealDTO,PulseReport,StageJourney} from '../src/lib/pulse-types';
const deal=(id:string,ownerId='82596016',amountValue=100,stageId='171385867',closeDateValue='2026-11-20'):DealDTO=>({id,name:id,url:'https://example.org/'+id,ownerId,owner:ownerId,amountValue,otfValue:120,stageId,closeDateValue,dealType:'Oportunidad',productToHire:'Desk',segment:'Outbound'} as DealDTO);
const won=deal('1','82596016',200,'174677684');
const chosen=deal('2');
const journey=(deal:DealDTO,entry='2026-11-01'):StageJourney=>({deal,entered:{E6:entry},days:{},createdAt:'2026-01-01'});
const report=(deals=[won,chosen]):PulseReport=>({generatedAt:'2026-11-13T10:00:00Z',stageJourneys:deals.map(d=>journey(d)),periods:{owners:{'82596016':'Gonza','331766554':'Otro'},quotas:{'2026-Q4':{'82596016':1000,'331766554':2000}},data:{'2026-Q4':{team:{wonDeals:deals.filter(d=>d.stageId==='174677684'),lostDeals:[]},owners:{}}}}} as unknown as PulseReport);
const input:ScenarioRequest={requestId:'a',scope:{owner:'82596016',role:'all',type:'all',periods:['2026-Q4'],basis:'close'},ids:['2'],simulationMonth:'2026-12',expected:{baseline:210,target:320,quota:1000}};
test('scenario names use a trimmed label or the local month of creation, including older snapshots',()=>{
 const createdAt='2026-12-01T01:30:00Z';
 const custom=buildQuotaScenario(report(),{...input,name:'  Renovaciones priorizadas  '},createdAt);
 expect(scenarioTitle(custom)).toBe('Renovaciones priorizadas');
 const unnamed=buildQuotaScenario(report(),{...input,name:'  '},createdAt);
 expect(unnamed.name).toBeUndefined();
 expect(unnamed.simulationMonth).toBe('2026-12');
 expect(scenarioTitle(unnamed)).toBe('Escenario · noviembre de 2026');
 expect(scenarioTitle({createdAt})).toBe(scenarioTitle(unnamed));
 expect(()=>buildQuotaScenario(report(),{...input,name:'x'.repeat(81)},createdAt)).toThrow('hasta 80');
});
test('renaming a saved scenario keeps its snapshot and supports the original creation-month title',()=>{
 const snapshot=buildQuotaScenario(report(),{...input,name:'Proyección original'},'2026-11-13T12:00:00Z');
 expect(withScenarioNameOverride(snapshot,null)).toBe(snapshot);
 expect(withScenarioNameOverride(snapshot,'Nuevo nombre')).toEqual({...snapshot,name:'Nuevo nombre'});
 expect(scenarioTitle(withScenarioNameOverride(snapshot,''))).toBe('Escenario · noviembre de 2026');
 expect(snapshot.name).toBe('Proyección original');
});
test('snapshot freezes baseline, selected contribution, timestamp and owner quota without team widening',()=>{
 const saved=buildQuotaScenario(report(),input,'2026-11-13T12:00:00Z');
 expect([saved.baseline,saved.contribution,saved.target,saved.quota]).toEqual([210,110,320,1000]);
 expect(saved.createdAt).toBe('2026-11-13T12:00:00Z');expect(saved.deals.map(d=>d.id)).toEqual(['2']);
 expect(()=>buildQuotaScenario(report(),{...input,ids:['2','3']},'x')).toThrow();
 expect(()=>buildQuotaScenario(report(),{...input,expected:{...input.expected,target:999}},'x')).toThrow('informe cambió');
});
test('rejects selected won, excluded, outside owner or period records',()=>{
 for(const d of [deal('2','other'),deal('2','82596016',100,'171385869'),deal('2','82596016',100,'174677684'),deal('2','82596016',100,'171385867','2027-01-01'),{...chosen,dealType:'Renovación'}])expect(()=>buildQuotaScenario(report([won,d]),input,'x')).toThrow();
});
test('mixed selections save the exact deals that contribute to the preview',()=>{
 const eligible={...chosen,closeDateValue:'2026-12-15'};
 const wallet={...deal('3'),productToHire:'Billetera Engage'};
 const outside=deal('4','82596016',300,'171385867','2026-09-30');
 const rows=[eligible,wallet,won,outside];
 const context={quota:1000,won:210,label:'Gonza · Q4',periods:input.scope.periods,wonIds:['1'],openIds:['2','3','4']};
 const preview=dealSelectionTotal(rows,rows.map(d=>d.id),context);
 const ids=preview.eligibleDeals.map(d=>d.id);
 expect(ids).toEqual(['2']);
 expect(preview).toMatchObject({count:4,excluded:3,contribution:110,total:320});
 expect(dealSelectionTotal(rows,['1','3','4'],context).eligibleDeals).toEqual([]);
 const simulationMonth=suggestedScenarioMonth(context.periods,preview.eligibleDeals,new Date('2026-11-13T15:00:00Z'));
 expect(simulationMonth).toBe('2026-12');
 const saved=buildQuotaScenario(report(rows),{...input,ids,simulationMonth,expected:{...input.expected,target:preview.total!}},'2026-11-13T15:00:00Z');
 expect(saved.deals.map(d=>d.id)).toEqual(ids);
 expect(saved.target).toBe(preview.total!);
});
test('comparison uses live outcomes while retaining the saved projection and unknowns',()=>{
 const saved=buildQuotaScenario(report(),input,'2026-11-13T12:00:00Z');
 const live={...report([won,deal('2','82596016',150,'174677684')]),generatedAt:'2026-12-01T15:00:00Z'};
 const actual=compareQuotaScenario(saved,live,Date.parse('2026-12-01T16:00:00Z'));
 expect([actual.actual,actual.delta,actual.won,actual.finished]).toEqual([370,50,1,false]);expect(saved.target).toBe(320);
 expect(actual.completion).toBe(370/320);
 expect(compareQuotaScenario(saved,report([won]),Date.parse('2027-02-01')).rows[0]?.status).toBe('Sin dato actual');
 expect(compareQuotaScenario(saved,report(),Date.parse('2027-02-01')).finished).toBe(true);
});
test('scenario products use the saved value or the latest report for older snapshots',()=>{
 const productsAtSave = 'Desk;Studio';
 const saved = buildQuotaScenario(report([won,{...chosen,productToHire:productsAtSave}]),input,'2026-11-13T12:00:00Z');
 const latest = report([won,{...chosen,productToHire:'Desk;Voice'}]);
 const [savedDeal] = saved.deals;
 const {productToHire, ...legacyDeal} = savedDeal!;
 const legacy = {...saved,deals:[legacyDeal]};

 expect(productToHire).toBe(productsAtSave);
 expect(compareQuotaScenario(saved,latest).rows[0]?.productToHire).toBe(productsAtSave);
 expect(compareQuotaScenario(legacy,latest).rows[0]?.productToHire).toBe('Desk;Voice');
 expect(compareQuotaScenario(legacy,report([won])).rows[0]?.productToHire).toBeUndefined();
 expect(compareQuotaScenario({...saved,deals:[{...savedDeal!,productToHire:null}]},latest).rows[0]?.productToHire).toBeNull();
});
test('ongoing completion uses the saved target and recognized results through the report day',()=>{
 const saved=buildQuotaScenario(report(),input,'2026-11-13T12:00:00Z');
 const live={...report([
  won,deal('2','82596016',150,'174677684','2026-12-03'),
  deal('3','82596016',500,'174677684','2026-12-04'),
 ]),generatedAt:'2026-12-03T15:00:00Z'};
 const compared=compareQuotaScenario(saved,live,Date.parse('2026-12-05T16:00:00Z'));
 expect([compared.actual,compared.delta,compared.completion,compared.attainment]).toEqual([370,50,370/320,37]);
 expect(compareQuotaScenario({...saved,target:0},live,Date.parse('2026-12-05T16:00:00Z')).completion).toBeNull();
});
test('entry-to-E6 comparison never falls back to close date',()=>{
 const s=buildQuotaScenario(report(),{...input,scope:{...input.scope,basis:'stage6'}},'2026-11-13T12:00:00Z');
 const live=report([won,deal('2','82596016',100,'174677684')]);live.stageJourneys[1]!.entered={E6:'2026-09-01'};
 const result=compareQuotaScenario(s,live);expect(result.won).toBe(0);expect(result.rows[0]?.status).toBe('Ganado fuera del criterio');expect(result.actual).toBe(210);
});

test('missing historical coverage remains unknown instead of a zero outcome',()=>{
 const saved=buildQuotaScenario(report(),input,'2026-11-13T12:00:00Z');
 const missing=report();missing.periods.data={};
 const actual=compareQuotaScenario(saved,missing);expect(actual.available).toBe(false);expect(actual.rows[0]?.status).toBe('Sin cobertura del período');
});

test('monthly scenarios finish at the Chilean calendar boundary and stop counting later wins',()=>{
 const saved=buildQuotaScenario(report(),{...input,simulationMonth:'2026-11'},'2026-11-13T12:00:00Z');
 const live={...report([won,deal('2','82596016',150,'174677684','2026-12-01')]),generatedAt:'2026-12-03T15:00:00Z'};
 const stillNovember=compareQuotaScenario(saved,live,Date.parse('2026-12-01T02:59:59Z'));
 expect(stillNovember.finished).toBe(false);
 const ended=compareQuotaScenario(saved,live,Date.parse('2026-12-03T16:00:00Z'));
 expect([ended.deadlineMonth,ended.finished,ended.awaitingCloseReport,ended.actual,ended.delta,ended.won]).toEqual(['2026-11',true,false,210,-110,0]);
 expect(ended.completion).toBe(210/320);
 expect(ended.rows[0]?.actualCloseMonth).toBe('2026-12');
 expect(compareQuotaScenario(saved,report(),Date.parse('2026-12-03T16:00:00Z')).awaitingCloseReport).toBe(true);
 expect(compareQuotaScenario({...saved,simulationMonth:undefined},live).deadlineMonth).toBeNull();
});

test('E6 attribution uses the recorded entry month for the outcome cutoff',()=>{
 const saved=buildQuotaScenario(report(),{...input,simulationMonth:'2026-11',scope:{...input.scope,basis:'stage6'}},'2026-11-13T12:00:00Z');
 const earlyEntry=deal('2','82596016',150,'174677684','2026-12-14');
 const lateEntry=deal('3','82596016',500,'174677684','2026-11-26');
 const live={...report([won,earlyEntry,lateEntry]),generatedAt:'2026-12-03T15:00:00Z'};
 live.stageJourneys[2]!.entered={E6:'2026-12-02'};
 const outcome=compareQuotaScenario(saved,live,Date.parse('2026-12-03T16:00:00Z'));
 expect([outcome.actual,outcome.delta,outcome.won]).toEqual([370,50,1]);
});

test('simulated month stays separate from the native CRM close date and belongs to the master period',()=>{
 const saved=buildQuotaScenario(report(),input,'2026-11-13T12:00:00Z');
 expect(saved.simulationMonth).toBe('2026-12');
 expect(saved.deals[0]?.simulatedCloseMonth).toBe('2026-12');
 expect(saved.deals[0]?.closeDateValue).toBe('2026-11-20');
 expect(chosen.closeDateValue).toBe('2026-11-20');
 expect(()=>buildQuotaScenario(report(),{...input,simulationMonth:'2027-01'},'x')).toThrow('filtro principal');
 expect(()=>buildQuotaScenario(report(),{...input,simulationMonth:'2026-13'},'x')).toThrow();
 expect(scenarioMonths(['2026-Q4'])).toEqual(['2026-10','2026-11','2026-12']);
 expect(suggestedScenarioMonth(['2026-Q4'],[chosen])).toBe('2026-11');
 const live=report([won,deal('2','82596016',100,'174677684','2026-12-15')]);
 const compared=compareQuotaScenario(saved,live);expect(compared.closedInPlannedMonth).toBe(1);
 expect(compared.rows[0]?.actualCloseMonth).toBe('2026-12');
 expect(compareQuotaScenario({...saved,simulationMonth:undefined,deals:saved.deals.map(({simulatedCloseMonth,...d})=>d)} as any,live).closedInPlannedMonth).toBe(0);
});

test('quarter timing persists without inventing a month and compares actual close quarters',()=>{
 const q={...input,simulationMonth:undefined,simulationQuarter:'2026-Q4'};
 const saved=buildQuotaScenario(report(),q,'2026-11-13T12:00:00Z');
 expect(compareQuotaScenario(saved,report(),Date.parse('2026-12-20')).finished).toBe(false);
 expect(compareQuotaScenario(saved,report(),Date.parse('2027-01-01T03:00:00Z')).finished).toBe(true);
 expect(saved.simulationQuarter).toBe('2026-Q4');expect(saved.simulationMonth).toBeUndefined();
 expect(saved.deals[0]?.simulatedCloseQuarter).toBe('2026-Q4');expect(saved.deals[0]?.simulatedCloseMonth).toBeUndefined();
 expect(saved.deals[0]?.closeDateValue).toBe('2026-11-20');
 expect([saved.baseline,saved.target,saved.quota]).toEqual([210,320,1000]);
 for(const date of ['2026-10-01','2026-11-15','2026-12-31']){
  const live=report([won,deal('2','82596016',100,'174677684',date)]);
  expect(compareQuotaScenario(saved,live).closedInPlannedPeriod).toBe(1);
 }
 const outside=report([won,deal('2','82596016',100,'174677684','2027-01-01')]);
 expect(compareQuotaScenario(saved,outside).closedInPlannedPeriod).toBe(0);
 expect(compareQuotaScenario(saved,report()).rows[0]?.closedInPlannedPeriod).toBeNull();
 expect(()=>buildQuotaScenario(report(),{...q,simulationQuarter:'2027-Q1'},'x')).toThrow('filtro principal');
 expect(()=>buildQuotaScenario(report(),{...q,simulationQuarter:'2026-Q5'},'x')).toThrow();
 expect(()=>buildQuotaScenario(report(),{...q,simulationMonth:'2026-11'},'x')).toThrow('no ambos');
 expect(()=>buildQuotaScenario(report(),{...q,simulationQuarter:undefined},'x')).toThrow();
});
