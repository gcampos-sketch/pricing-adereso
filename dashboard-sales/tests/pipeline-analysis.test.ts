import { choosePipelineCohort, pipelineCohortDates, pipelineLocalDay, previousPipelineCohorts, scopePipelineCohort } from '../src/lib/pipeline-cohorts';
import { diagnosePipelineCohort } from '../src/lib/pipeline-cohort-diagnosis';
import { buildPipelineTrends, originTrendKey, pipelineTrendChange, sumPipelineTrends } from '../src/lib/pipeline-stage-trends';
import { describe, expect, test } from 'bun:test';
import { acquisitionOf } from '../src/lib/deal-segment';
import { commercialCreationSourceGroup } from '../src/lib/loss-creation-source';
import {
  contactRole, creationPeriod, currentOutcome, inboundAdCoverage, isProspectingCandidate, layoutPipelineFlow, meetingBooked, meetingHeld,
  pipelineColumns, serviceToChurn, trackedMetaAd, wasWon, type PipelineDeal,
} from '../src/lib/pipeline-analysis';
import { toggleProfilePoint, profileRouteMembers, layoutPipelineTrace, pipelineTraceIds, selectPipelineTrace, togglePipelineTraceNode, traceStageJourneys } from '../src/lib/pipeline-trace';

const deal = (id: string, overrides: Partial<PipelineDeal> = {}): PipelineDeal => ({
  id, name: id, stage: '171385866', entries: {}, commercial: true, createdAt: '2026-01-03T12:00:00Z',
  motion: 'Inbound', segment: 'Inbound', source: 'Form de Contacto Inbound', sourceLabel: 'Formulario',
  industry: 'Retail', dealType: 'Oportunidad', role: 'Sin rol registrado', campaign: 'Sin campaña rastreada', adId: null,
  contactRead: true, ...overrides,
});

describe('pipeline analysis', () => {
  test('uses the Chilean creation cohort and rejects an unknown or future date', () => {
    const now = Date.parse('2026-04-05T12:00:00Z');
    expect(creationPeriod('2026-04-01T01:00:00Z', now)).toBe('2026-Q1');
    expect(creationPeriod('2026-04-01T05:00:00Z', now)).toBe('2026-Q2');
    expect(creationPeriod('2026-04-06T01:00:00Z', now)).toBeNull();
    expect(creationPeriod(null, now)).toBeNull();
  });

  test('counts the SDR stage history on the same commercial deal without inferring skipped stages', () => {
    const moved = deal('1', { entries: { '1300101808': '2026-01-07T12:00:00Z' } });
    expect(meetingBooked(moved)).toBe(true);
    expect(meetingHeld(moved)).toBe(false);
    expect(wasWon(moved)).toBe(false);
    expect(pipelineColumns('all', 'sdr').map(column => column.title).slice(3, 7))
      .toEqual(['Prospección ABM', 'Reunión agendada', 'No show 1', 'Reunión reagendada']);
    expect(pipelineColumns('all', 'sales').some(column => column.title === 'E3.1 Cotización SP')).toBe(true);
  });

  test('keeps historic wins and requires a chronological E8 to current churn sequence', () => {
    const churn = deal('1', { stage: '178228041', entries: {
      '173990327': '2026-02-01T12:00:00Z', '178228041': '2026-02-02T12:00:00Z',
    } });
    expect(wasWon(churn)).toBe(true);
    expect(serviceToChurn(churn)).toBe(true);
    expect(currentOutcome(churn)).toBe('Churn tras E8');
    expect(currentOutcome({ ...churn, entries: {} })).toBe('Churn sin secuencia E8 verificada');
    expect(serviceToChurn({ ...churn, entries: { ...churn.entries, '178228041': '2026-01-03T13:00:00Z' } })).toBe(false);
  });

  test('attributes the earliest valid Meta visit once and prioritizes labeled key contacts', () => {
    const contact = (id: string, url: string, time: string, key = 'false', labels: string[] = []) => ({
      id, labels, properties: { hs_analytics_first_url: url, hs_analytics_first_visit_timestamp: time, key_contact: key },
    });
    const earlier = '2026-01-01T12:00:00Z';
    const contacts = [
      contact('5', 'https://example.com?hsa_net=facebook&hsa_ad=111', earlier, 'true', ['Champion']),
      contact('4', 'https://example.com?hsa_net=facebook&hsa_ad=222&hsa_cam=300', earlier, 'false', ['Usuario final']),
      contact('2', 'https://example.com?hsa_net=google&hsa_ad=333', earlier),
      contact('3', 'https://example.com?hsa_net=facebook&hsa_ad=444', '2026-01-05T12:00:00Z'),
      contact('1', 'https://example.com?hsa_net=facebook&hsa_ad=555&hsa_ad=666', earlier),
    ];
    expect(trackedMetaAd(contacts, '2026-01-02T12:00:00Z')).toMatchObject({ id: '222', campaign: 'Campaña Meta 300' });
    expect(contactRole(contacts)).toBe('Champion');
    expect(isProspectingCandidate({ motion: 'Inbound', source: 'Prospección SDR' })).toBe(false);
    expect(isProspectingCandidate({ motion: 'Sin clasificar', source: 'Prospección SDR' })).toBe(true);
  });

  test('conserves exact cohort membership through every Sankey column and connection', () => {
    const deals = Array.from({ length: 12 }, (_, index) => deal(String(index), {
      stage: index % 2 ? '171385866' : '1300101811', industry: `Industria ${index}`,
    }));
    const graph = layoutPipelineFlow(deals, pipelineColumns('all', 'summary'));
    const ids = deals.map(row => row.id).sort();
    for (const [depth, column] of graph.columns.entries()) {
      expect(column.nodes.flatMap(node => node.members.map(row => row.id)).sort()).toEqual(ids);
      if (depth < graph.columns.length - 1) {
        expect(graph.links.filter(link => link.depth === depth).flatMap(link => link.members.map(row => row.id)).sort()).toEqual(ids);
      }
    }
    expect(graph.columns[2]?.nodes.at(-1)?.members).toHaveLength(4);
  });
});

test('keeps ads with the same Creative Analytics name separate and filters the exact route', () => {
  const creative = { name: 'Automatización', format: 'Video' };
  const deals = [
    deal('1', { adId: '12312312345678901', creative, entries: { '173990327': '2026-03-02T12:00:00Z' } }),
    deal('2', { adId: '12312312345678902', creative }),
    deal('3', { adId: null }),
  ];
  const columns = pipelineColumns('Inbound', 'summary');
  const graph = layoutPipelineFlow(deals, columns);
  const sameName = graph.columns[0]!.nodes.filter(node => node.name === creative.name);
  expect(sameName.map(node => [node.key, node.detail])).toEqual([
    ['Anuncio Meta 12312312345678901', 'Video'], ['Anuncio Meta 12312312345678902', 'Video'],
  ]);
  const selected = new Set(sameName[0]!.members.map(row => row.id));
  const route = layoutPipelineFlow(deals.filter(row => selected.has(row.id)), columns);
  expect(route.links.every(link => link.members.length === 1 && link.members[0]?.id === '1')).toBe(true);
  expect(route.columns.find(column => column.title === 'E8 Servicio iniciado')?.nodes[0]?.name).toBe('E8 Servicio iniciado');
});


test('Inbound coverage keeps unattributed and unread deals visible outside the ad ranking', () => {
  const rows = [
    deal('1', { adId: '100', creative: { name: 'Creativo', format: 'Video' } }),
    deal('2', { adId: '200', creative: { name: 'Otro creativo', format: '' } }),
    deal('3', { adId: '300' }),
    deal('4'),
    deal('5', { contactRead: false }),
  ];
  const coverage = inboundAdCoverage(rows);
  expect(coverage.tracked.map(row => row.id)).toEqual(['1', '2', '3']);
  expect(coverage).toMatchObject({ untracked: 1, pending: 1, named: 2, formatted: 1 });
});

test('compact Inbound conserves every deal and distinguishes a win, a loss and recorded service', () => {
  const rows = [
    deal('1', { adId: '100', stage: '173990327' }),
    deal('2', { adId: '100', stage: '171385869', entries: { '174677684': '2026-02-01T12:00:00Z' } }),
    deal('3', { adId: '200', stage: '171385869' }),
    deal('4', { stage: '171385866' }),
  ];
  const compact = layoutPipelineFlow(rows, pipelineColumns('Inbound', 'compact'), true);
  expect(compact.columns.map(column => column.title)).toEqual(['Anuncio rastreado', 'Reunión concretada', 'Resultado comercial', 'Servicio E8']);
  expect(compact.columns[2]!.nodes.map(node => node.name).sort()).toEqual([
    'Ganado registrado', 'Ganado y pérdida registrada', 'Pérdida registrada', 'Sin cierre registrado',
  ]);
  expect(compact.columns[3]!.nodes.find(node => node.name === 'Llegó a E8')?.members.map(row => row.id)).toEqual(['1']);
  for (const column of compact.columns) expect(column.nodes.flatMap(node => node.members.map(row => row.id)).sort()).toEqual(['1', '2', '3', '4']);
  expect(pipelineColumns('Inbound', 'summary').length).toBeGreaterThan(compact.columns.length);
});

describe('pipeline trace', () => {
  const point = (key: string, ...ids: string[]) => ({ key, label: key, ids: new Set(ids) });

  test('intersects successive points and unions separate paths without double counting', () => {
    const source = point('Formulario', '1', '2');
    const industry = point('Retail', '1', '3');
    const first = selectPipelineTrace([], source, false);
    const refined = selectPipelineTrace(first, industry, false);
    expect([...pipelineTraceIds(refined)]).toEqual(['1']);
    expect([...pipelineTraceIds(selectPipelineTrace(refined, industry, false))]).toEqual(['1', '2']);
    expect([...pipelineTraceIds(selectPipelineTrace(refined, point('Otro recorrido', '3'), false))]).toEqual([]);
    expect([...pipelineTraceIds(selectPipelineTrace(refined, industry, true))]).toEqual(['1', '3']);
  });

  test('draws only matching deals at a shared node and keeps their ribbon continuous', () => {
    const deals = [
      deal('1', { sourceLabel: 'Formulario', industry: 'Retail' }),
      deal('2', { sourceLabel: 'Referido', industry: 'Salud' }),
    ];
    const graph = layoutPipelineFlow(deals, [
      { title: 'Fuente', value: row => row.sourceLabel },
      { title: 'Reunión', value: () => 'Agendada' },
      { title: 'Industria', value: row => row.industry },
    ]);
    const shared = graph.columns[1]!.nodes[0]!;
    const trace = layoutPipelineTrace(graph, new Set(['1']));
    expect(trace.counts.get(shared)).toBe(1);
    expect(trace.links.map(({ source, target }) => [source.name, target.name])).toEqual([
      ['Formulario', 'Agendada'], ['Agendada', 'Retail'],
    ]);
    expect(trace.links[0]!.width).toBe(shared.height / 2);
    expect(trace.links[0]!.y2).toBe(trace.links[1]!.y1);
  });

  test('can trace forward from a middle column and preserve exact highlighted memberships', () => {
    const deals = [
      deal('1', { sourceLabel: 'Formulario', industry: 'Retail' }),
      deal('2', { sourceLabel: 'Referido', industry: 'Retail' }),
      deal('3', { sourceLabel: 'Formulario', industry: 'Salud' }),
    ];
    const graph = layoutPipelineFlow(deals, [
      { title: 'Fuente', value: row => row.sourceLabel },
      { title: 'Reunión', value: () => 'Agendada' },
      { title: 'Industria', value: row => row.industry },
    ]);
    const trace = layoutPipelineTrace(graph, new Set(['1', '3']), 1);
    expect(trace.counts.has(graph.columns[0]!.nodes[0]!)).toBe(false);
    expect(trace.counts.get(graph.columns[1]!.nodes[0]!)).toBe(2);
    expect(trace.links.map(({ depth, target, matched }) => [depth, target.name, matched.map(row => row.id)])).toEqual([
      [1, 'Retail', ['1']], [1, 'Salud', ['3']],
    ]);
    expect(layoutPipelineTrace(graph, new Set(['1']), 2).links).toEqual([]);
  });

  test('bars intersect, a same-column change replaces one condition and a second path compares groups', () => {
    const first = { key: 'source', column: 'source', label: 'Fuente', depth: 0, ids: new Set(['1', '2']) };
    const later = { key: 'industry', column: 'industry', label: 'Industria', depth: 1, ids: new Set(['2', '3']) };
    const previous = togglePipelineTraceNode([], first, false);
    const replacement = togglePipelineTraceNode(previous, later, false);
    expect([...pipelineTraceIds(replacement)]).toEqual(['2']);
    expect(togglePipelineTraceNode(replacement, later, false)).toEqual(previous);
    const changed = togglePipelineTraceNode(replacement, { ...later, key: 'other', ids: new Set(['1']) }, false);
    expect([...pipelineTraceIds(changed)]).toEqual(['1']);
    const combined = togglePipelineTraceNode(previous, later, true);
    expect([...pipelineTraceIds(combined, 0)]).toEqual(['1', '2']);
    expect([...pipelineTraceIds(combined, 1)]).toEqual(['1', '2', '3']);
  });

  test('a meeting route follows only connected journeys and keeps loss branches for those same deals', () => {
    const flows = [
      { id: 'close', from: 'E4', to: 'E6', deals: ['a', 'c'] },
      { id: 'lost', from: 'E4', to: 'Perdido', deals: ['b', 'd'] },
      { id: 'proposal', from: 'E1', to: 'E4', deals: ['a', 'b'] },
      { id: 'entry', from: 'E0', to: 'E1', deals: ['a'] },
    ];
    const trace = traceStageJourneys(['E0', 'E1', 'E4', 'E6'], flows, 'E1', ['a', 'b', 'c'], id => id);
    expect([...trace.links.entries()]).toEqual([['proposal', ['a', 'b']], ['close', ['a']], ['lost', ['b']], ['entry', ['a']]]);
    expect([...trace.stages.get('E4')!]).toEqual(['a', 'b']);
    expect([...trace.stages.get('E0')!]).toEqual(['a']);
    const reverse = traceStageJourneys(['E0', 'E1', 'E4', 'E6'], flows, 'E6', ['a'], id => id);
    expect([...reverse.links.keys()]).toEqual(['close', 'proposal', 'entry']);
    expect(reverse.links.has('lost')).toBe(false);
  });
});

describe('pipeline overview', () => {
  test('uses the same milestones in each view and keeps E6, activation and current outcomes separate', () => {
    const entered = '2026-01-05T12:00:00Z';
    const churn = deal('1', { stage: '178228041', entries: {
      '1025498163': entered, '1300101810': entered, '171385866': entered, '174677684': entered,
      '1278792585': entered, '1086544542': entered, '173990327': entered,
    } });
    const lost = deal('2', { stage: '171385869', entries: { '171385866': entered } });
    const lostInDevelopment = deal('3', { stage: '1372234925', entries: { '1086544542': entered } });
    const inService = deal('4', { stage: '173990327', entries: { '171385869': entered } });
    const columns = pipelineColumns('all', 'overview');
    expect(pipelineColumns('Inbound', 'overview')).toBe(columns);
    expect(pipelineColumns('Outbound', 'overview')).toBe(columns);
    const graph = layoutPipelineFlow([churn, lost, lostInDevelopment, inService], columns, true);
    expect(graph.columns.map(column => column.title)).toEqual([
      'Origen / fuente', 'Reunión agendada', 'Reunión concretada', 'Valorizado (E4)',
      'Ganado (E6)', 'Warning (E6.1)', 'Desarrollo (E6.2)', 'Servicio (E8)', 'Estado actual',
    ]);
    expect(graph.columns[4]?.nodes.find(node => node.name === 'Ganado (E6)')?.members.map(row => row.id)).toEqual(['1']);
    expect(graph.columns[7]?.nodes.find(node => node.name === 'Servicio (E8)')?.members.map(row => row.id)).toEqual(['1', '4']);
    expect(graph.columns[8]?.nodes.map(node => node.name).sort())
      .toEqual(['Churn', 'Deal perdido', 'En servicio hoy', 'Perdido en desarrollo']);
  });

  test('groups recorded sources without treating unconfirmed SDR prospects as Outbound', () => {
    expect(['KAM', 'KAM Adereso - Recuperación', 'Account Exec', 'AE Cassper', 'Customer Success', 'CS Cassper']
      .map(commercialCreationSourceGroup)).toEqual(['KAM', 'KAM', 'AE', 'AE', 'CS', 'CS']);
    expect(commercialCreationSourceGroup('Referido por KAM')).toBeUndefined();
    const evidence = { fuente_de_creacion: 'Prospección SDR', negocio_inbound: 'false', dealtype: 'newbusiness' };
    const source = evidence.fuente_de_creacion;
    const firstColumn = pipelineColumns('all', 'overview')[0]!;
    expect(firstColumn.value(deal('1', { source, motion: acquisitionOf(evidence) }))).toBe('Outbound');
    expect(firstColumn.value(deal('2', { source, motion: acquisitionOf({ ...evidence, negocio_inbound: null }) }))).toBe('SDR sin clasificar');
    expect(firstColumn.value(deal('3', { source, motion: acquisitionOf({ ...evidence, dealtype: 'Upsell' }) }))).toBe('SDR sin clasificar');
    expect(firstColumn.value(deal('4', { source, motion: acquisitionOf({ ...evidence, negocio_inbound: 'true' }) }))).toBe('Inbound');
  });
});

describe('pipeline stage trends', () => {
  test('uses six closed Chilean months and native dates across creation cohorts', () => {
    const now = Date.parse('2026-12-01T02:00:00Z'); // Still November in Coyhaique.
    const older = deal('10', { createdAt: '2025-02-01T12:00:00Z', stage: '178228041', entries: {
      '1025498163': '2026-05-01T02:00:00Z', // Still April in Coyhaique.
      '1300101808': '2026-06-05T12:00:00Z',
      '174677684': '2026-07-01T12:00:00Z',
      '173990327': '2026-08-10T12:00:00Z',
      '178228041': '2026-10-15T12:00:00Z',
    } });
    const sdr = deal('11', { createdAt: '2026-09-01T12:00:00Z', source: 'Prospección SDR', motion: 'Sin clasificar', entries: {
      '1300101810': '2026-06-10T12:00:00Z',
      '171385863': '2026-07-12T12:00:00Z',
      '171385866': '2026-11-10T12:00:00Z',
    } });
    const report = buildPipelineTrends([older, older, sdr, deal('12', { stage: '174677684' })], now);
    expect(report.months).toEqual(['2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10']);
    const inbound = sumPipelineTrends(report, scope => scope.motion === 'Inbound');
    expect(inbound.get('Ganado (E6)')).toEqual([0, 0, 1, 0, 0, 0]);
    expect(inbound.get('Servicio (E8)')).toEqual([0, 0, 0, 1, 0, 0]);
    expect(inbound.get('Churn')).toEqual([0, 0, 0, 0, 0, 1]);
    expect(inbound.has('Reunión agendada')).toBeFalse();
    const all = sumPipelineTrends(report, () => true);
    expect(all.get('Reunión concretada')).toEqual([0, 1, 0, 0, 0, 0]);
    expect(all.get(originTrendKey('SDR sin clasificar'))).toEqual([0, 0, 0, 0, 1, 0]);
    expect(all.has('Valorizado (E4)')).toBeFalse();
  });

  test('compares three-month totals and keeps percentages off a small or absent baseline', () => {
    expect(pipelineTrendChange([3, 4, 3, 2, 6, 7])).toEqual({ first: 10, last: 15, fraction: .5, direction: 'up' });
    expect(pipelineTrendChange([5, 4, 1, 0, 3, 0]).direction).toBe('down');
    expect(pipelineTrendChange([10, 0, 10, 16, 1, 4]).direction).toBe('flat');
    expect(pipelineTrendChange([0, 0, 1, 0, 0, 5]).fraction).toBeNull();
    expect(pipelineTrendChange([0, 0, 0, 0, 0, 5]).direction).toBe('new');
    expect(pipelineTrendChange([0, 0, 0, 0, 0, 0]).direction).toBe('none');
  });

  test('shows cards for stages with zero deals without adding bars or links', () => {
    const graph = layoutPipelineFlow([deal('1')], pipelineColumns('all', 'overview'), true, true);
    const stage = graph.columns[4]?.nodes.find(node => node.name === 'Ganado (E6)');
    expect(stage).toMatchObject({ members: [], height: 0 });
    expect(graph.links.some(link => link.source === stage || link.target === stage)).toBeFalse();
    expect(graph.columns.at(-1)?.nodes.find(node => node.name === 'Churn')?.members).toEqual([]);
  });
});

describe('pipeline time explorer', () => {
  const readAt = '2026-11-30T14:00:00Z';

  test('uses local creation dates and steps over real weeks without filling unselected quarters', () => {
    expect(pipelineLocalDay('2026-10-01T02:59:59Z')).toBe('2026-09-30');
    const windows = pipelineCohortDates(['2026-Q1', '2026-Q3', '2026-Q4'], readAt, 'week');
    expect(windows.find(window => window.start === '2026-09-28')?.end).toBe('2026-10-04');
    expect(windows.some(window => window.start.startsWith('2026-05'))).toBe(false);
    expect(windows.at(-1)).toEqual({ start: '2026-11-30', end: '2026-11-30' });
    expect(choosePipelineCohort(windows, '2026-05-12')).toBe(windows.findIndex(window => window.start === '2026-07-01'));
    expect(scopePipelineCohort(['2026-09-28', '2026-10-04', '2026-10-05'], { start: '2026-09-28', end: '2026-10-04' }, day => day))
      .toEqual(['2026-09-28', '2026-10-04']);
    const days = pipelineCohortDates(['2026-Q4'], readAt, 'day');
    const index = choosePipelineCohort(days, '2026-11-26');
    expect(previousPipelineCohorts(days, index, readAt).map(window => window.start))
      .toEqual(['2026-10-29', '2026-11-05', '2026-11-12', '2026-11-19']);
    expect(previousPipelineCohorts(days, days.length - 1, readAt)).toEqual([]);
  });

  test('uses exact meeting membership, positive-amount closures and current development losses', () => {
    const entered = '2026-01-09T12:00:00Z';
    const rows = [
      deal('1', { stage: '174677684', hasPositiveAmount: true, entries: { '1025498163': entered, '1300101810': entered } }),
      deal('2', { stage: '1372234925', hasPositiveAmount: true, entries: { '1025498163': entered, '1086544542': entered } }),
      deal('3', { stage: '1372234925', hasPositiveAmount: false, source: 'Customer Success' }),
      deal('4', { stage: '171385863', entries: { '1300101810': entered } }),
      deal('5', { stage: '178228041', hasPositiveAmount: true }),
    ];
    const diagnosis = diagnosePipelineCohort(rows, [10, 12, 11], 40);
    expect(diagnosis.metrics.find(metric => metric.label === 'Concretadas')?.detail).toContain('1 concretadas de 2 agendadas');
    expect(diagnosis.metrics.find(metric => metric.label === 'WR de cohorte')?.detail).toContain('1 ganados de 2 cerrados');
    expect(diagnosis.findings.map(finding => finding.label)).toEqual(['Captación', 'Desarrollo']);
    expect(diagnosePipelineCohort(rows, [], 1).findings).toEqual([]);
  });
});

test('profile routes intersect the same deals across earlier and later columns', () => {
  const rows = [
    { id: '1', type: 'Oportunidad', size: 'Mediana', fit: 'Bajo', score: '80–100', status: 'Ganado' },
    { id: '2', type: 'Oportunidad', size: 'Grande', fit: 'Bajo', score: '80–100', status: 'Abierto' },
    { id: '3', type: 'Oportunidad', size: 'Mediana', fit: 'Alto', score: '80–100', status: 'Perdido' },
  ];
  const graph = layoutPipelineFlow(rows, (['type','size','fit','score','status'] as const)
    .map(key => ({ title: key, value: (row: typeof rows[number]) => row[key] })));
  const node = (index: number, name: string) => graph.columns[index]!.nodes.find(item => item.name === name)!;
  const points = [node(2, 'Bajo'), node(1, 'Mediana'), node(3, '80–100')];
  const selected = profileRouteMembers(points);
  expect(selected.map(row => row.id)).toEqual(['1']);
  const trace = layoutPipelineTrace(graph, new Set(selected.map(row => row.id)));
  expect(trace.links.map(link => link.depth).sort()).toEqual([0, 1, 2, 3]);
  expect(trace.counts.get(node(4, 'Ganado'))).toBe(1);
  expect(profileRouteMembers([...points, node(4, 'Abierto')])).toEqual([]);
  const size = { column: 'size', key: 'Grande' };
  const fit = { column: 'fit', key: 'Bajo' };
  const next = toggleProfilePoint([fit, { column: 'size', key: 'Mediana' }], size);
  expect(next).toEqual([fit, size]);
  expect(toggleProfilePoint(next, size)).toEqual([fit]);
});


test('budget diagnosis compares actual ICP medians for the exact current closed cohorts', () => {
  const budget = 'Presupuesto (No hay capacidad de pago)';
  const rows = [
    deal('a', { stage: '171385869', lossReasons: [budget], icpScore: 0 }),
    deal('b', { stage: '171385869', lossReasons: [budget, 'Otro'], icpScore: 60 }),
    deal('c', { stage: '171385869', lossReasons: [budget], icpScore: null }),
    deal('d', { stage: '171385869', lossReasons: ['Otro'], icpScore: 90 }),
    deal('e', { stage: '174677684', icpScore: 80 }),
    deal('f', { stage: '173990327', icpScore: 100 }),
    deal('g', { stage: '174677684', icpScore: 110 }),
    deal('open', { icpScore: 100 }),
    deal('churn', { stage: '178228041', lossReasons: [budget], icpScore: 100 }),
    deal('sdr', { commercial: false, stage: '1300101811', lossReasons: [budget], icpScore: 100 }),
  ];
  const result = diagnosePipelineCohort(rows, [], 40).budgetFit;
  expect(result?.budget.median).toBe(30);
  expect(result?.budget.evaluated).toBe(2);
  expect(result?.budget.deals.map(row => row.id)).toEqual(['a', 'b', 'c']);
  expect(result?.lost.median).toBe(60);
  expect(result?.won.median).toBe(90);
  expect(result?.won.evaluated).toBe(2);
  expect(diagnosePipelineCohort(rows.map(row => ({ ...row, icpScore: null })), [], 40).budgetFit?.budget.median).toBeNull();
  expect(diagnosePipelineCohort(rows, [], 1).budgetFit).toBeNull();
});
