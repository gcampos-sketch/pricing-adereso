import { expect, test } from 'bun:test';
import { analysisFields, companyFields, deliveryFields, caseGroups, caseCombination, matchesCase, NO_CASE, diioSummary, axisLabel, filterValue, axes, kpiStatus } from '../src/lib/diio-use-cases';
import { buildLossSankey } from '../src/lib/loss-sankey';
import type { InsightDeal } from '../src/lib/insights-types';
import { profileFlowColumns, type PipelineProfileDeal } from '../src/lib/pipeline-profile';

const first = { id: '1', useCases: ' Atención;Cambios, devoluciones y garantías; Atención;;', amountValue: 50,
  diio: diioSummary({ canales_a_conectar: 'WhatsApp;Instagram;WhatsApp', cantidad_de_tickets: '0', spiced_critical_event: '  ', spiced_pain: '  dolor ' }) };
const second = { id: '2', useCases: null, amountValue: 0, diio: diioSummary({ diio_caso_de_uso: 'Atención' }) };
const third = { ...first, id: '3', amountValue: 30, useCases: 'Cambios, devoluciones y garantías;Atención' };
const input = [first, first, second, third];

test('Diio map separates 25 deal fields and six company signals with no change to health', () => {
  const properties = new Set([...analysisFields, ...Object.keys(deliveryFields)]);
  expect(properties.size).toBe(25);
  expect(properties.has('diio_caso_de_uso_alternativas')).toBe(true);
  expect(Object.keys(companyFields)).toHaveLength(6);
  expect(Object.keys(companyFields).some(key => properties.has(key) || key === 'salud')).toBe(false);
});
test('independent options, punctuation, repeated IDs and free text are handled separately', () => {
  const groups = caseGroups(input);
  expect([groups.total, groups.known, groups.multiple]).toEqual([3, 2, 2]);
  expect(groups.rows.map(row => row.members.length)).toEqual([2, 2, 1]);
  expect(caseCombination(first)).toBe(caseCombination(third));
  expect(matchesCase(first, 'Cambios, devoluciones y garantías')).toBe(true);
  expect(matchesCase(first, 'Cambios')).toBe(false);
  expect(matchesCase(second, 'Atención')).toBe(false);
  expect(matchesCase(second, NO_CASE)).toBe(true);
  expect(second.diio.hasCaseText).toBe(true);
  expect(first.diio.spiced).toBe(1);
  expect(first.diio.hasEvent).toBe(false);
  expect(axisLabel(first, 'volume')).toBe('0');
  expect(axisLabel(second, 'volume')).toBe('Sin dato');
  expect(kpiStatus({ metrica_de_exito: 'Tasa', linea_base_del_kpi: '0', meta_del_kpi: '5', resultado_actual_del_kpi: '0' })).toBe('Con resultado');
});
test('every drilldown preserves exact members and channels never count twice', () => {
  for (const axis of axes) {
    for (const group of caseGroups(input, axis).rows) {
      expect([first, second, third].filter(row => matchesCase(row, filterValue(axis, group.name)))).toEqual(group.members);
    }
  }
  expect(caseGroups(input, 'channels').rows.map(row => row.members.length)).toEqual([2, 2, 1]);
});
test('Diio Sankey conserves count and revenue in every order and dimension including zero MRR', () => {
  const rows = input.map(row => ({ ...row, status: 'lost', lostStage: 'E4', lostReason: 'Precio' } as InsightDeal));
  for (const axis of axes) {
    const graph = buildLossSankey(rows, 'cases', undefined, ['reason', 'cases', 'stage'], axis);
    for (const kind of ['cases', 'reason', 'stage']) {
      const nodes = graph.nodes.filter(node => node.kind === kind);
      expect(nodes.flatMap(node => node.deals)).toHaveLength(3);
      expect(nodes.reduce((sum, node) => sum + node.amount, 0)).toBe(80);
    }
    expect(graph.links.reduce((sum, link) => sum + link.value, 0)).toBe(6);
    expect(graph.links.reduce((sum, link) => sum + link.amount, 0)).toBe(160);
  }
  const profile = profileFlowColumns(['cases','channels','volume','spiced','kpi'], new Map());
  expect(profile[1]!.value(first as unknown as PipelineProfileDeal)).toBe(caseCombination(first));
});

test('Distingue estado operativo, viabilidad y fecha en riesgo conservando los identificadores de HubSpot', () => {
  expect(deliveryFields.sspp_estado_del_avance).toBe('Estado operativo del proyecto');
  expect(deliveryFields.diio_status_puesta_en_marcha_proyecto).toBe('Viabilidad de salida a producción');
  expect(deliveryFields.sspp_fecha_de_salida_a_produccion_en_riesgo).toBe('Fecha de salida a producción en riesgo');
});
