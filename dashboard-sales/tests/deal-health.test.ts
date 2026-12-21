import { expect, test } from 'bun:test';
import { highestOpportunityRisk, implementationScore, implementationStage, opportunityRisks, opportunityStatus, readDealHealth } from '../src/lib/deal-health';
import { compareDealSort } from '../src/lib/deal-table-sort';
import type { DealDTO } from '../src/lib/pulse-types';

test('native opportunity and independent project evidence remain separate', () => {
  const props: Record<string,string> = {
    diio__salud_de_la_oportunidad: 'red',
    diio__riesgos_de_la_oportunidad: 'high · Falta aprobación\nmedium · Revisión pendiente',
    adobo_salud_implementacion: '0', adobo_salud_implementacion_basada_en_diio: '82',
    adobo_tendencia_salud_implementacion: 'Mejora', adobo_motivo_salud_implementacion: 'Motivo',
    score_de_salud_de_implementacion: '101', adobo_salud_empresa: '90',
  };
  const health = readDealHealth(key => props[key]);
  expect(opportunityStatus(health.opportunity.diio__salud_de_la_oportunidad).label).toBe('Crítica');
  expect(opportunityRisks(health.opportunity.diio__riesgos_de_la_oportunidad).map(x=>x.label)).toEqual(['Alto','Medio']);
  expect(health.implementation.adobo_salud_implementacion).toBe('0');
  expect(health.implementation.adobo_salud_implementacion_basada_en_diio).toBe('82');
  expect(health.implementation.score_de_salud_de_implementacion).toBeUndefined();
  expect(implementationScore(health.implementation)).toBe(0);
  expect(Object.keys(health.implementation)).not.toContain('adobo_salud_empresa');
});
test('empty or unknown values never become a healthy deal', () => {
  expect(opportunityStatus(undefined).rank).toBeNull();
  expect(opportunityRisks(undefined)).toEqual([]);
  expect(opportunityRisks('Motivo sin gravedad')[0]?.label).toBe('Sin gravedad');
  expect(implementationScore(readDealHealth(() => '').implementation)).toBeNull();
  expect(implementationStage('174677684')).toBe(true);
  expect(implementationStage('1278792585')).toBe(true);
  expect(implementationStage('1086544542')).toBe(true);
  expect(implementationStage('213244763')).toBe(false);
  expect(implementationStage('171385868')).toBe(false);
  expect(implementationStage('173990327')).toBe(false);
});
test('critical risk dominates high risk regardless of native narrative order', () => {
  const risks = opportunityRisks('high · Falta aprobación\ncritical · Bloqueo contractual\nmedium · Fecha pendiente');
  expect(highestOpportunityRisk(risks)?.label).toBe('Crítico');
  expect(highestOpportunityRisk([...risks].reverse())?.label).toBe('Crítico');
  expect(highestOpportunityRisk([])).toBeUndefined();
});
test('sorting health keeps unknowns after records with evidence', () => {
  const row = (id: string, status?: string) => ({ id, stageId:'174677684', health:readDealHealth(key=>key==='diio__salud_de_la_oportunidad'?status:undefined) }) as DealDTO;
  const deals = [row('unknown'),row('healthy','green'),row('critical','red')];
  expect([...deals].sort((a,b)=>compareDealSort(a,b,[{key:'opportunityHealth',dir:'desc'}])).map(x=>x.id)).toEqual(['critical','healthy','unknown']);
});
