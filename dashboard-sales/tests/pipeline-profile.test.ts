import { expect, test } from 'bun:test';
import { layoutPipelineFlow } from '../src/lib/pipeline-analysis';
import {
  missingIndustry, missingProduct, missingSize, pipelineEntry, pipelineProductRanking, pipelineProducts,
  productCombination, profileBusinessType, profileColumns, scopePipelineProfile, type PipelineProfileDeal,
} from '../src/lib/pipeline-profile';
import type { MeetingEvent } from '../src/lib/meeting-metrics';

const now = Date.parse('2026-11-20T15:00:00Z');
const deal = (id: string, extras: Partial<PipelineProfileDeal> = {}): PipelineProfileDeal => ({
  id, name: id, url: '', owner: 'Comercial', segment: 'Inbound', type: 'newbusiness', typeLabel: 'Oportunidad',
  industry: 'Retail', size: 'Mediana', products: [], stage: '171385863', stageLabel: 'Reunión comercial',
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
  const graph = layoutPipelineFlow(deals, profileColumns);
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
