import { expect, test } from 'bun:test';
import { layoutPipelineFlow } from '../src/lib/pipeline-analysis';
import {
  defaultProfileIntermediates, missingIndustry, missingProduct, missingSize, pipelineEntry, pipelineProductRanking, pipelineProducts,
  productCombination, profileBusinessType, profileFlowColumns, scopePipelineProfile, type PipelineProfileDeal,
} from '../src/lib/pipeline-profile';
import type { MeetingEvent } from '../src/lib/meeting-metrics';
import { profileMoneyStats, profileMrrClusters, profileProductQuantities, readProfilePricing } from '../src/lib/pipeline-profile-pricing';

const now = Date.parse('2026-11-20T15:00:00Z');
const deal = (id: string, extras: Partial<PipelineProfileDeal> = {}): PipelineProfileDeal => ({
  id, name: id, url: '', owner: 'Comercial', segment: 'Inbound', type: 'newbusiness', typeLabel: 'Oportunidad',
  industry: 'Retail', size: 'Mediana', products: [], stage: '171385863', stageLabel: 'Reunión comercial',
  pricing: { currency: null, mrr: null, setup: null, quantities: {} },
  enteredAt: '2026-10-01T10:00:00Z', ...extras,
});
const meeting = (id: string, date: string, dealIds: string[], startedAt?: string): MeetingEvent => ({
  id, date, dealIds, type: 'unknown', ...(startedAt ? { startedAt } : {}),
});

test('a meeting and a deal contribute once, with only verified deal IDs and dates in the selected quarter', () => {
  const old = deal('old', { enteredAt: '2025-10-01T10:00:00Z' });
  const entered = deal('entered');
  const events = [
    meeting('m1', '2026-10-01', ['old', 'old', 'outside-scope']),
    meeting('m1', '2026-10-01', ['old']),
    meeting('m2', '2026-10-02', ['old']),
    meeting('past', '2026-09-30', ['entered']),
    meeting('future', '2026-11-20', ['entered'], '2026-11-20T18:00:00Z'),
    meeting('impossible', '2026-11-31', ['entered']),
    meeting('unlinked', '2026-10-01', ['outside-scope']),
  ];
  const byMeeting = scopePipelineProfile([old, old, entered], events, ['2026-Q4'], now, 'meetings');
  expect(byMeeting.deals).toEqual([old]);
  expect(byMeeting.meetings.map(event => event.id)).toEqual(['m1', 'm2']);
  expect(byMeeting.meetingsByDeal.get(old.id)).toHaveLength(2);
  expect(scopePipelineProfile([old, entered], [], ['2026-Q4'], now, 'entered').deals).toEqual([entered]);
});

test('pipeline entry chooses the earliest valid E0/E1 date and uses the business time zone', () => {
  const enteredAt = pipelineEntry(['2026-10-02T01:00:00Z', '2026-10-01T01:00:00Z'], now);
  expect(enteredAt).toBe('2026-10-01T01:00:00.000Z');
  expect(scopePipelineProfile([deal('boundary', { enteredAt })], [], ['2026-Q3'], now, 'entered').deals).toHaveLength(1);
  expect(pipelineEntry(['garbage', '2026-12-01T01:00:00Z', null], now)).toBeNull();
});

test('product combinations conserve deals and exact labels while the ranking counts each product per deal', () => {
  const labels = new Map([['a', 'Studio / Voice'], ['b', 'Desk']]);
  const first = deal('first', { products: pipelineProducts('b;a;b', labels) });
  const second = deal('second', { products: pipelineProducts('a;b', labels), type: 'upsell', typeLabel: 'Upsell' });
  const third = deal('third', { industry: missingIndustry, size: missingSize });
  const deals = [first, second, third];
  expect(productCombination(first)).toBe('Studio / Voice + Desk');
  const graph = layoutPipelineFlow(deals, profileFlowColumns(defaultProfileIntermediates, new Map()));
  for (const column of graph.columns) expect(column.nodes.reduce((sum, node) => sum + node.members.length, 0)).toBe(3);
  for (let depth = 0; depth < graph.columns.length - 1; depth++) {
    expect(graph.links.filter(link => link.depth === depth).flatMap(link => link.members.map(row => row.id)).sort())
      .toEqual(['first', 'second', 'third']);
  }
  expect(graph.columns.at(-1)?.nodes.map(node => node.name)).toEqual(['Studio / Voice + Desk', missingProduct]);
  expect(pipelineProductRanking(deals).map(row => row.deals.length)).toEqual([2, 2]);
  expect(profileBusinessType({ type: 'Upsell (mas de los mismo)' })).toBe('upsell');
  expect(profileBusinessType({ type: 'Cross sell (producto nuevo)' })).toBe('other');
});

test('MRR clusters partition the cohort at exact boundaries and keep currencies and missing values distinct', () => {
  const value = (id: string, amount: string | null, currency: string | null) => deal(id, {
    pricing: readProfilePricing({ hs_mrr: amount, deal_currency_code: currency }),
  });
  const deals = [
    value('zero', '0', 'USD'), value('under', '249.99', 'USD'), value('edge', '250', 'USD'),
    value('next', '500', 'USD'), value('large', '5000', 'USD'), value('uf', '5', 'CLF'),
    value('unknown', null, 'USD'), value('unknown-currency', '500', null),
  ];
  const clusters = new Map(profileMrrClusters(deals).map(cluster => [cluster.key, cluster.deals.map(row => row.id)]));
  expect(clusters.get('USD:0')).toEqual(['zero']);
  expect(clusters.get('USD:0:250')).toEqual(['under']);
  expect(clusters.get('USD:250:500')).toEqual(['edge']);
  expect(clusters.get('USD:500:1000')).toEqual(['next']);
  expect(clusters.get('USD:5000:Infinity')).toEqual(['large']);
  expect(clusters.get('CLF:5:10')).toEqual(['uf']);
  expect(clusters.get('unknown')).toEqual(['unknown']);
  expect(clusters.get('no-currency')).toEqual(['unknown-currency']);
  expect([...clusters.values()].flat().sort()).toEqual(deals.map(row => row.id).sort());
  expect(profileMoneyStats(deals)).toEqual([
    { currency: 'CLF', known: 1, total: 5, typical: 5 },
    { currency: 'USD', known: 5, total: 5999.99, typical: 250 },
  ]);
});

test('selecting intermediate columns builds direct or expanded paths for the same scoped businesses', () => {
  const first = deal('first', { products: pipelineProducts('Desk', new Map()) });
  const second = deal('second', { products: pipelineProducts('Desk', new Map()) });
  const rows = [first, second];
  const labels = new Map([[first.id, { key: 'USD:500:1000', label: 'USD 500 a <1.000' }]]);
  const direct = layoutPipelineFlow(rows, profileFlowColumns([], labels));
  expect(direct.columns.map(column => column.title)).toEqual(['Tipo de negocio', 'Productos a contratar']);
  expect(direct.links.map(link => link.members)).toEqual([rows]);
  const expanded = layoutPipelineFlow(rows, profileFlowColumns(['mrr', 'industry'], labels));
  expect(expanded.columns.map(column => column.title)).toEqual(['Tipo de negocio', 'Rango de MRR', 'Industria', 'Productos a contratar']);
  expect(expanded.columns[1]?.nodes.map(node => [node.name, node.members.map(deal => deal.id)]))
    .toEqual([['Sin MRR registrado', ['second']], ['USD 500 a <1.000', ['first']]]);
  for (let depth = 0; depth < expanded.columns.length - 1; depth++) {
    expect(expanded.links.filter(link => link.depth === depth).flatMap(link => link.members.map(deal => deal.id)).sort())
      .toEqual(['first', 'second']);
  }
});

test('quantities and setup use only native fields and shared quantities are never credited to multiple products', () => {
  const raw = {
    hs_mrr: '', amount: '900', moneda_cotizacion: 'USD', otf: '0',
    cantidad_de_tickets: '1800', cantidad_conv_addon_studio_agent: '600', cantidad_minutos_addon_llamada_ia: '50',
  };
  const pricing = readProfilePricing(raw);
  expect(pricing).toMatchObject({ currency: null, mrr: null, setup: 0 });
  const single = deal('single', { pricing, products: pipelineProducts('Desk+Studio;Llamada IA (Bolsa minutos)', new Map()) });
  const shared = deal('shared', { pricing, products: pipelineProducts('Desk+Studio;Studio Agent', new Map()) });
  expect(profileProductQuantities('Desk+Studio', [single, shared])).toEqual([
    { field: 'cantidad_de_tickets', typical: 1800, known: 1 },
    { field: 'cantidad_conv_addon_studio_agent', typical: 600, known: 1 },
  ]);
  expect(profileProductQuantities('Studio Agent', [shared])).toEqual([]);
  expect(profileProductQuantities('Llamada IA (Bolsa minutos)', [single])).toEqual([
    { field: 'cantidad_minutos_addon_llamada_ia', typical: 50, known: 1 },
  ]);
  const verifiedMoney = deal('verified', { pricing: readProfilePricing({ ...raw, deal_currency_code: 'USD' }) });
  expect(profileMoneyStats([single, verifiedMoney], 'setup')).toEqual([{ currency: 'USD', known: 1, total: 0, typical: 0 }]);
  expect(profileMoneyStats([verifiedMoney])).toEqual([]);
});

test('optional Adobo ICP axes preserve unknowns, unvalidated fit and score boundaries', () => {
  const columns = profileFlowColumns(['size', 'icpFit', 'icpScore', 'status'], new Map());
  expect(columns.map(c => c.key)).toEqual(['type', 'size', 'icpFit', 'icpScore', 'status', 'products']);
  const values = ['0', '19.9', '20', '40', '60', '80', '100', '101', '-1', '', null];
  expect(values.map(icpScore => columns[3]!.value(deal('1', { icpScore })))).toEqual([
    '0–<20', '0–<20', '20–<40', '40–<60', '60–<80', '80–100', '80–100', 'Sin dato', 'Sin dato', 'Sin dato', 'Sin dato',
  ]);
  expect(['alto', 'medio', 'bajo', 'no_validado', null, 'other'].map(icpFit =>
    columns[2]!.value(deal('1', { icpFit })))).toEqual(['Alto', 'Medio', 'Bajo', 'No validado', 'Sin dato', 'Sin dato']);
});
