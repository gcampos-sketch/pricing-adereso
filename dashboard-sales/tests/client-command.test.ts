import { test, expect } from 'bun:test';
import { companyScore, companyRisk, companyRiskMonths, matchesCompanyFilter, riskAt, compareClientPriority } from '../src/lib/client-command';
import type { ClientProgressCompany } from '../src/lib/client-progress';
const c = (overrides: Partial<ClientProgressCompany> = {}): ClientProgressCompany => ({
  id:'1', name:'Cuenta', csm:null, health:null, employees:null, mrrUsd:null, criticalIncident:null, lastCriticalIncidentReason:null,...overrides,
});
test('missing values do not establish a healthy or overdue account',()=>{
  expect(companyScore(c())).toBeNull();
  expect(companyRisk(c())).toBe('Sin evaluar');
  expect(matchesCompanyFilter(c(),'overdue')).toBe(false);
  expect(matchesCompanyFilter(c(),'unscored')).toBe(true);
  expect(companyScore(c({adobo:[{label:'Salud empresa',value:'0/100'}]}))).toBe(0);
});
test('risk and critical evidence prioritize an account independently of score',()=>{
  const high=c({adobo:[{label:'Nivel de riesgo',value:'Alto'}]});
  const overdue=c({opportunity:[{label:'Vencidos de Adereso',value:'2'}]});
  expect(matchesCompanyFilter(high,'attention')).toBe(true);
  expect(matchesCompanyFilter(overdue,'overdue')).toBe(true);
  expect(compareClientPriority(high,overdue)).toBeLessThan(0);
});
test('only dated historical values count; conflicting versions and blank versions stay unknown',()=>{
  const account=c({riskHistory:[{at:'2026-07-10T00:00:00Z',value:'Alto'},{at:'2026-08-10T00:00:00Z',value:'Bajo'},{at:'2026-09-10T00:00:00Z',value:''}]});
  expect(riskAt(account,Date.parse('2026-07-01'))).toBe('Sin evaluar');
  expect(riskAt(account,Date.parse('2026-08-20'))).toBe('Bajo');
  expect(riskAt(account,Date.parse('2026-09-20'))).toBe('Sin evaluar');
  const months=companyRiskMonths([account,c()], '2026-12-18T15:00:00Z');
  expect(months.length).toBe(6);
  expect(months[0].counts.Alto).toBe(1);
  expect(months[0].counts['Sin evaluar']).toBe(1);
  expect(months[5].counts['Sin evaluar']).toBe(2);
});

test('conflicted timestamps, unrecognized labels and invalid dates never establish low risk', () => {
  const at = '2026-12-01T15:00:00Z';
  const cutoff = Date.parse('2026-12-21T20:00:00Z');
  expect(riskAt(c({riskHistory:[{at,value:'Alto'},{at,value:'Bajo'}]}),cutoff)).toBe('Sin evaluar');
  expect(riskAt(c({riskHistory:[{at,value:'Por validar'}]}),cutoff)).toBe('Sin evaluar');
  expect(riskAt(c({riskHistory:[{at:'sin fecha',value:'Bajo'}]}),cutoff)).toBe('Sin evaluar');
  expect(riskAt(c({riskHistory:[{at:'2026-12-22T00:00:00Z',value:'Bajo'}]}),cutoff)).toBe('Sin evaluar');
});

test('month-end uses Coyhaique boundaries and current month stops at the report read', () => {
  const account=c({riskHistory:[
    {at:'2026-12-01T02:59:59Z',value:'Alto'},
    {at:'2026-12-01T03:00:00Z',value:'Bajo'},
    {at:'2026-12-22T00:00:00Z',value:'Medio'},
  ]});
  const months=companyRiskMonths([account], '2026-12-21T20:00:00Z');
  expect(months[4].counts.Alto).toBe(1);
  expect(months[4].counts.Bajo).toBe(0);
  expect(months[5].counts.Bajo).toBe(1);
  expect(months[5].counts.Medio).toBe(0);
  expect(months[5].partial).toBe(true);
  expect(months.slice(0,5).every(m=>!m.partial)).toBe(true);
  expect(companyRiskMonths([account], 'no fecha')).toEqual([]);
  const beforeMidnight=companyRiskMonths([account], '2026-12-01T02:59:59Z');
  expect(beforeMidnight[5].label).toMatch(/nov/);
});

test('monthly buckets conserve the current cohort while erased history remains unknown', () => {
  const accounts=[
    c({id:'1',riskHistory:[{at:'2026-01-01T00:00:00Z',value:'Alto'}]}),
    c({id:'2',riskHistory:[{at:'2026-07-01T00:00:00Z',value:'Bajo'},{at:'2026-10-01T00:00:00Z',value:''}]}),
    c({id:'3'}),
  ];
  const months=companyRiskMonths(accounts,'2026-12-21T20:00:00Z');
  for (const month of months) expect(Object.values(month.counts).reduce((sum,n)=>sum+n,0)).toBe(3);
  expect(months[5].counts).toEqual({Alto:1,Medio:0,Bajo:0,'Sin evaluar':2});
});

test('independent risk, critical incident and overdue signals overlap without changing native scores', () => {
  const account=c({health:'Churn',criticalIncident:'Sí',adobo:[{label:'Salud empresa',value:'0/100'},{label:'Nivel de riesgo',value:'Por validar'}],opportunity:[{label:'Vencidos del cliente',value:'2'}]});
  expect(companyScore(account)).toBe(0);
  expect(companyRisk(account)).toBe('Sin evaluar');
  expect(matchesCompanyFilter(account,'attention')).toBe(true);
  expect(matchesCompanyFilter(account,'overdue')).toBe(true);
  expect(matchesCompanyFilter(account,'Bajo')).toBe(false);
  expect(matchesCompanyFilter(c({health:'Churn'}),'attention')).toBe(false);
});
