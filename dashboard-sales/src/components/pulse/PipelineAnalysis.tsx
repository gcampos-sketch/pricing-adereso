import { DiioSource } from './DiioSource';
import { DiioDetail } from './DiioDetail';
import { CaseFilter } from './UseCases';
import { analysisLabels, axes, axisLabel, type Axis, NO_CASE, matchesCase, caseCombination } from '@/lib/diio-use-cases';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { getPipelineAnalysis } from '@/lib/pipeline-analysis.functions';
import {
  STAGES, adKey, adLabel, creativeFormat, hasStage, inboundAdCoverage, layoutPipelineFlow, meetingBooked, meetingHeld, nativeTime, overviewLosses, overviewMilestones, pipelineColumns,
  reachedCommercial, reachedStage6, serviceToChurn, wasInService, wasLost, wasWon,
  type PipelineDeal, type PipelineReport, type RouteDetail, type StageId, type View,
} from '@/lib/pipeline-analysis';
import { layoutPipelineTrace, pipelineTraceIds, selectPipelineTrace, togglePipelineTraceNode, type PipelineTrace } from '@/lib/pipeline-trace';
import { commercialCreationSourceGroup } from '@/lib/loss-creation-source';
import { sankeyNodeTrend, sankeyTrendBins, sankeyTrendSummary } from '@/lib/sankey-trends';
import { choosePipelineCohort, pipelineCohortAge, pipelineCohortDates, pipelineLocalDay, previousPipelineCohorts, scopePipelineCohort, type CohortMode } from '@/lib/pipeline-cohorts';
import { diagnosePipelineCohort } from '@/lib/pipeline-cohort-diagnosis';
import type { RoleFilter } from '@/lib/owner-roles';
import { PipelineFunnelReadout, PipelineTimeControl, type TimeControlProps } from './PipelineTimeExplorer';
import { SankeyTrendLine } from './SankeyTrendLine';
import { CopyDealLinksButton } from './CopyControls';
import { SankeyOrderControl, useSankeyColumnOrder } from './SankeyColumnOrder';
import './PipelineAnalysis.css';

const hubSpotAdsUrl = 'https://app.hubspot.com/ads/23480943/';
const dealUrl = (id: string) => `https://app.hubspot.com/contacts/23480943/record/0-3/${id}?utm_source=hub_comercial&utm_medium=pipeline_analysis`;
const number = new Intl.NumberFormat('es-CL');
const percent = new Intl.NumberFormat('es-CL', { style: 'percent', maximumFractionDigits: 1 });
const formatDate = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Coyhaique', dateStyle: 'medium', timeStyle: 'short' });
const views = [['all', 'Todo el pipeline'], ['Inbound', 'Inbound'], ['Outbound', 'Outbound'], ['Sin clasificar', 'Sin clasificar']] as const;
const routes = [['overview', 'Pipeline resumido'], ['compact', 'Anuncios y conversión'], ['summary', 'Recorrido completo'], ['sdr', 'Detalle SDR'], ['sales', 'Detalle Comercial'], ['activation', 'Detalle activación']] as const;

type Drill = { title: string; deals: PipelineDeal[] };
type Props = { owner: string; role: RoleFilter; periods: string[]; rangeLabel: string; refreshKey: string; segment?: string | undefined };

export function PipelineAnalysis({ owner, role, periods, rangeLabel, refreshKey, segment }: Props) {
  const query = useQuery({
    queryKey: ['pipeline-analysis', owner, role, periods, refreshKey],
    queryFn: async () => JSON.parse(await getPipelineAnalysis({ data: { periods, role, owner } })) as PipelineReport,
    staleTime: 90_000,
    retry: false,
  });
  if (query.isPending) return <p className="empty-state" role="status">Leyendo los hitos y contactos de HubSpot…</p>;
  if (query.isError) return <div className="empty-state" role="alert">No se pudo completar la lectura del pipeline. <button type="button" className="tab" onClick={() => void query.refetch()}>Reintentar</button></div>;
  return <PipelineAnalysisView key={`${owner}:${role}:${rangeLabel}:${segment}`} report={query.data} periods={periods} rangeLabel={rangeLabel} segment={segment} />;
}

function options(deals: PipelineDeal[], value: (deal: PipelineDeal) => string) {
  return [...new Set(deals.map(value))].sort((a, b) => a.localeCompare(b, 'es'));
}

const breakdowns = {
  channels: ['Canales', (deal: PipelineDeal) => axisLabel(deal, 'channels')],
  volume: ['Conversaciones base', (deal: PipelineDeal) => axisLabel(deal, 'volume')],
  event: ['Evento crítico', (deal: PipelineDeal) => axisLabel(deal, 'event')],
  spiced: ['Campos SPICED', (deal: PipelineDeal) => axisLabel(deal, 'spiced')],
  cases: ['Casos de uso · combinación', (deal: PipelineDeal) => caseCombination(deal)],
  industry: ['Industria', (deal: PipelineDeal) => deal.industry],
  ad: ['Anuncio rastreado', adKey],
  format: ['Tipo de creativo', creativeFormat],
  campaign: ['Campaña', (deal: PipelineDeal) => deal.campaign],
  role: ['Rol del contacto', (deal: PipelineDeal) => deal.role],
  type: ['Tipo de deal', (deal: PipelineDeal) => deal.dealType],
  source: ['Fuente de creación', (deal: PipelineDeal) => deal.sourceLabel],
} as const;
type Breakdown = keyof typeof breakdowns;
const segmentNames: Record<string, string> = { inbound: 'Inbound', outbound: 'Outbound', upsell: 'Upsell', crossSell: 'Cross sell' };
function matchesAcquisition(deal: Pick<PipelineDeal, 'motion' | 'segment'>, view: View, segment: string | undefined) {
  const selected = segment ? segmentNames[segment] : undefined;
  return (!selected || deal.segment === selected) && (view === 'all' || deal.motion === view);
}

const metrics = [
  ['Deals', () => true],
  ['Agendadas', meetingBooked], ['Concretadas', meetingHeld], ['En Comercial', reachedCommercial],
  ['Valorizados E4', (deal: PipelineDeal) => hasStage(deal, '171385866')], ['Ganados', wasWon], ['Perdidos', wasLost],
  ['Llegaron a E8', wasInService], ['En servicio hoy', (deal: PipelineDeal) => deal.stage === '173990327'], ['Churn tras E8', serviceToChurn],
] as const;

const primaryRankingColumns = ['Ganados', 'Llegaron a E8', 'Concretadas'] as const;
const inboundRankingMetrics = primaryRankingColumns.flatMap(column => metrics.filter(([label]) => label === column));

function splitAdLabel(label: string) {
  if (label.length <= 36) return [label];
  const space = label.lastIndexOf(' ', 36);
  const split = space >= 22 ? space : 36;
  const tail = label.slice(split).trimStart();
  return [label.slice(0, split), tail.length > 36 ? `${tail.slice(0, 35)}…` : tail];
}

const meetingLabels: Record<string, { short: string; missing: string; missingFull: string; evidence: string }> = {
  'Reunión agendada': {
    short: 'Agendada',
    missing: 'Sin agenda',
    missingFull: 'Sin agendamiento registrado en este deal',
    evidence: 'Reunión agendada o reagendada en SDR',
  },
  'Reunión concretada': {
    short: 'Concretada',
    missing: 'Sin registro',
    missingFull: 'Sin registro de reunión concretada en este deal',
    evidence: 'Reunión concretada en SDR o paso por E1 Reunión comercial',
  },
};

function fullNodeLabel(column: string, name: string) {
  return name === 'Sin registro' ? meetingLabels[column]?.missingFull ?? name : name;
}

function splitOverviewLabel(label: string) {
  if (label.length <= 16) return [label];
  const split = label.lastIndexOf(' ', 16);
  return split > 0 ? [label.slice(0, split), label.slice(split + 1)] : [label];
}

function adSubtitle(first: PipelineDeal | undefined) {
  if (!first?.adId) return '';
  return `${creativeFormat(first)} · ID …${first.adId.slice(-9)}`;
}

function flowTone(name: string) {
  if (name.startsWith('Ganado y')) return 'mixed';
  if (['Ganado registrado', 'Llegó a E8', 'Ganado (E6)', 'Servicio (E8)', 'En servicio hoy'].includes(name)) return 'positive';
  if (['Pérdida registrada', 'Deal perdido', 'Perdido en desarrollo', 'Piloto perdido', 'Churn'].includes(name)) return 'negative';
  if (name === 'Sin cierre registrado' || name === 'E8 sin registro' || name === 'Sin registro' || name === 'Sin anuncio rastreado' || name === 'Lectura pendiente') return 'muted';
  return undefined;
}

const milestoneStages = new Map<string, readonly StageId[]>(overviewMilestones);
const lossStages = new Map<string, readonly StageId[]>(overviewLosses);

function pipelineTrendDay(deal: PipelineDeal, title: string, label: string, overview: boolean) {
  const stages = overview
    ? title === 'Estado actual' ? lossStages.get(label) : title === label ? milestoneStages.get(title) : undefined
    : undefined;
  if (!stages) return pipelineLocalDay(deal.createdAt);
  const earliest = Math.min(...stages.map(id => nativeTime(deal.entries[id])).filter(Number.isFinite));
  return Number.isFinite(earliest) ? pipelineLocalDay(new Date(earliest).toISOString()) : '';
}

export function PipelineAnalysisView({ report, periods, rangeLabel, segment }: { report: PipelineReport; periods: string[]; rangeLabel: string; segment?: string | undefined }) {
  const [dateMode, setDateMode] = useState<CohortMode>('period');
  const [dateAnchor, setDateAnchor] = useState<string | null>(null);
  const [view, setView] = useState<View>('all');
  const [rankByRate, setRankByRate] = useState(false);
  const [route, setRoute] = useState<RouteDetail>('overview');
  const [sourceGroup, setSourceGroup] = useState('');
  const [source, setSource] = useState<string | null>(null);
  const [caseFilter, setCaseFilter] = useState("");
  const [industry, setIndustry] = useState<string | null>(null);
  const [breakdown, setBreakdown] = useState<Breakdown>('industry');
  const [focus, setFocus] = useState<string | null>(null);
  const [paths, setPaths] = useState<PipelineTrace>([]);
  const [addPath, setAddPath] = useState(false);
  const [drill, setDrill] = useState<Drill | null>(null);
  const returnFocus = useRef<Element | null>(null);
  const graphHeading = useRef<HTMLHeadingElement>(null);
  const overview = route === 'overview';
  const showEmptyMilestones = overview && Boolean(report.historicalDeals ?? report.trends);
  const isInbound = view === 'Inbound';
  const inboundDetail = isInbound && !overview;
  const compact = inboundDetail && route === 'compact';
  const [expanded, setExpanded] = useState(false);
  const [rankingDetail, setRankingDetail] = useState(false);
  const [rankMetric, setRankMetric] = useState<(typeof metrics)[number][0]>('Ganados');

  const population = useMemo(() => report.deals.filter(deal =>
    matchesAcquisition(deal, view, segment)),
  [report.deals, segment, view]);
  const bySourceGroup = useMemo(() => population.filter(deal =>
    !sourceGroup || commercialCreationSourceGroup(deal.source) === sourceGroup), [population, sourceGroup]);
  const sources = useMemo(() => [...new Map(bySourceGroup.map(deal => [deal.source, deal.sourceLabel])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1], 'es')), [bySourceGroup]);
  const bySource = useMemo(() => bySourceGroup.filter(deal => source === null || deal.source === source), [bySourceGroup, source]);
  const industries = useMemo(() => options(bySource, deal => deal.industry), [bySource]);
  const byIndustry = useMemo(() => bySource.filter(deal => industry === null || deal.industry === industry), [bySource, industry]);
  const [diioAxis, setDiioAxis] = useState<Axis | ''>('');
  const scoped = useMemo(() => byIndustry.filter(deal => matchesCase(deal, caseFilter)), [byIndustry, caseFilter]);
  const windows = useMemo(() => dateMode === 'period' ? [] : pipelineCohortDates(periods, report.readAt, dateMode), [periods, report.readAt, dateMode]);
  const dateIndex = choosePipelineCohort(windows, dateAnchor ?? pipelineLocalDay(report.readAt));
  const selectedDates = overview ? windows[dateIndex] ?? null : null;
  const dayById = useMemo(() => new Map(report.deals.map(deal => [deal.id, pipelineLocalDay(deal.createdAt)])), [report.deals]);
  const filteredCohort = useMemo(() => scopePipelineCohort(scoped, selectedDates, deal => dayById.get(deal.id) ?? ''),
    [scoped, selectedDates, dayById]);
  const funnel = useMemo(() => [
    { label: 'Deals creados', deals: filteredCohort },
    ...overviewMilestones.map(([label, ids]) => ({ label, deals: filteredCohort.filter(deal => ids.some(id => hasStage(deal, id))) })),
  ], [filteredCohort]);
  const diagnosis = useMemo(() => {
    const earlier = previousPipelineCohorts(windows, dateIndex, report.readAt).map(dates =>
      scopePipelineCohort(scoped, dates, deal => dayById.get(deal.id) ?? '').length);
    return diagnosePipelineCohort(filteredCohort, earlier, pipelineCohortAge(selectedDates, report.readAt));
  }, [windows, dateIndex, report.readAt, scoped, dayById, filteredCohort, selectedDates]);
  const coverage = useMemo(() => inboundAdCoverage(scoped), [scoped]);
  const adRanking = isInbound && (breakdown === 'ad' || breakdown === 'format' || breakdown === 'campaign');
  const rankingDeals = adRanking ? coverage.tracked : scoped;
  const [groupLabel, groupBy] = breakdowns[breakdown];
  const deals = useMemo(() => filteredCohort.filter(deal => focus === null || groupBy(deal) === focus), [filteredCohort, focus, groupBy]);
  const definitions = useMemo(() => {
    const columns = [...pipelineColumns(view, route)];
    if (diioAxis) columns.splice(1, 0, { title: analysisLabels[diioAxis], value: deal => axisLabel(deal, diioAxis), limit: 8,
      keep: [NO_CASE, 'Sin dato'], otherLabel: 'Otros valores' });
    return new Map(columns.map(column => [column.title, column]));
  }, [view, route, diioAxis]);
  const defaultColumns = useMemo(() => [...definitions.keys()], [definitions]);
  const columnOrder = useSankeyColumnOrder('analysis', defaultColumns, `${view}:${route}`);
  const customOrder = columnOrder.order.some((title, index) => title !== defaultColumns[index]);
  const graph = useMemo(() => layoutPipelineFlow(deals, columnOrder.order.map(title => definitions.get(title)!), overview || compact, true, inboundDetail ? 68 : 55),
    [deals, definitions, columnOrder.order, overview, compact, inboundDetail]);
  const orderedPaths = useMemo(() => paths.map(path => path.map(anchor => {
    const depth = anchor.column === undefined ? -1 : columnOrder.order.indexOf(anchor.column);
    return depth < 0 ? anchor : { ...anchor, depth };
  }).sort((a, b) => (a.depth ?? 0) - (b.depth ?? 0))), [paths, columnOrder.order]);
  const { bins, cadence } = useMemo(() => sankeyTrendBins({ periods, readDay: pipelineLocalDay(report.readAt),
    ...(selectedDates ? { through: selectedDates.end } : {}) }), [periods, report.readAt, selectedDates]);
  const historical = useMemo(() => [...scoped, ...(report.historicalDeals ?? []).filter(deal =>
    matchesCase(deal, caseFilter) && matchesAcquisition(deal, view, segment) && (industry === null || deal.industry === industry) &&
    (source === null || deal.source === source) && (!sourceGroup || commercialCreationSourceGroup(deal.source) === sourceGroup)
  )], [scoped, caseFilter, report.historicalDeals, view, segment, industry, source, sourceGroup]);
  const trendSeries = useMemo(() => new Map(columnOrder.order.map(title => {
    const definition = definitions.get(title)!;
    const contactBased = title === 'Anuncio rastreado' || title === 'Rol del contacto';
    const contactFocus = focus !== null && (breakdown === 'ad' || breakdown === 'format' || breakdown === 'campaign');
    const observations = historical.map(deal => {
      const label = definition.value(deal);
      return { id: deal.id, row: label, days: [pipelineTrendDay(deal, title, label, overview)], deal };
    });
    const uncoveredDays = contactBased || contactFocus
      ? observations.filter(({ deal }) => !deal.contactRead).flatMap(({ days }) => days)
      : [];
    const scoped = observations.filter(({ deal }) => focus === null || groupBy(deal) === focus);
    const options = { observedOnly: !report.historicalDeals, uncoveredDays };
    const series = sankeyNodeTrend(bins, scoped, label => label, options);
    const selected = orderedPaths.length ? sankeyNodeTrend(bins, scoped.filter(({ deal }) =>
      orderedPaths.some(path => path.every(anchor => anchor.historicalMatch?.(deal)))),
    label => label, options) : series;
    return [title, (node: (typeof graph.columns)[number]['nodes'][number], traced: boolean) =>
      (traced ? selected : series)(node.members.length ? node.members.map(definition.value) : [node.key])] as const;
  })), [definitions, columnOrder.order, historical, bins, focus, breakdown, groupBy, overview, report.historicalDeals, orderedPaths]);
  const traceIds = useMemo(() => pipelineTraceIds(paths), [paths]);
  const trace = useMemo(() => orderedPaths.length ? layoutPipelineTrace(graph, traceIds) : null, [graph, orderedPaths, traceIds]);
  const tracedDeals = deals.filter(deal => traceIds.has(deal.id));
  const currentPath = paths.at(-1);
  const buckets = useMemo(() => {
    const groups = new Map<string, PipelineDeal[]>();
    for (const deal of rankingDeals) {
      const name = groupBy(deal);
      const rows = groups.get(name) ?? [];
      rows.push(deal);
      groups.set(name, rows);
    }
    return [...groups].map(([key, rows]) => {
      const first = rows[0]!;
      const name = breakdown === 'ad' ? adLabel(first) : key;
      const detail = breakdown === 'ad' ? adSubtitle(first) : '';
      const counts = new Map(metrics.map(([label, test]) => [label, rows.filter(test).length]));
      const rankCount = counts.get(rankMetric) ?? 0;
      return { key, name, detail, rows, counts, rankCount, rate: rankCount / rows.length };
    }).sort((a, b) => (rankByRate ? b.rate - a.rate : b.rankCount - a.rankCount) ||
      b.rows.length - a.rows.length || a.name.localeCompare(b.name, 'es'));
  }, [rankingDeals, breakdown, groupBy, rankMetric, rankByRate]);

  function open(title: string, members: PipelineDeal[], trigger: Element) {
    returnFocus.current = trigger;
    setDrill({ title, deals: members });
  }

  const contactRead = deals.filter(deal => deal.contactRead).length;
  const columnWidths = graph.columns.map(column => overview ? 132 : column.title === 'Anuncio rastreado' ? 282 : compact ? 180 : 164);
  const width = columnWidths.reduce((sum, column) => sum + column, 0);
  const columnX = (index: number) => columnWidths.slice(0, index).reduce((sum, column) => sum + column, 0);
  const activeLabel = focus && (buckets.find(row => row.key === focus)?.name ?? focus);
  const clearTrace = () => { setPaths([]); setAddPath(false); };
  const timeControl: TimeControlProps = {
    mode: dateMode, windows, index: dateIndex, rangeLabel,
    onMode: mode => { setDateMode(mode); clearTrace(); },
    onIndex: index => { if (windows[index]) { setDateAnchor(windows[index].end); clearTrace(); } },
    onDate: day => { setDateAnchor(day); clearTrace(); },
  };
  const clearRoute = () => { setFocus(null); clearTrace(); };
  const matchNode = (depth: number, members: PipelineDeal[]) => {
    const value = definitions.get(graph.columns[depth]!.title)!.value;
    const values = new Set(members.map(value));
    return (deal: PipelineDeal) => values.has(value(deal));
  };
  const traceLink = (link: (typeof graph.links)[number]) => {
    const from = matchNode(link.depth, link.source.members);
    const to = matchNode(link.depth + 1, link.target.members);
    setPaths(previous => selectPipelineTrace(previous, {
      key: edgeKey(link), label: linkLabel(link), depth: link.depth, column: JSON.stringify([graph.columns[link.depth]!.title, graph.columns[link.depth + 1]!.title]),
      ids: new Set(link.members.map(deal => deal.id)), historicalMatch: deal => from(deal) && to(deal),
    }, addPath));
    setAddPath(false);
  };
  const edgeKey = ({ depth, source, target }: (typeof graph.links)[number]) =>
    JSON.stringify([graph.columns[depth]?.title, source.key, graph.columns[depth + 1]?.title, target.key]);
  const linkLabel = ({ depth, source, target }: (typeof graph.links)[number]) =>
    `${fullNodeLabel(graph.columns[depth]!.title, source.name)} → ${fullNodeLabel(graph.columns[depth + 1]!.title, target.name)}`;
  const ribbon = ({ depth, width: thickness, y1, y2 }: (typeof graph.links)[number]) => {
    const x1 = columnX(depth) + 24, x2 = columnX(depth + 1) + 11, mid = (x1 + x2) / 2;
    return `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2} L${x2},${y2 + thickness} C${mid},${y2 + thickness} ${mid},${y1 + thickness} ${x1},${y1 + thickness} Z`;
  };
  const resetGroup = () => { clearRoute(); setExpanded(false); };
  const dismissRoute = () => { clearRoute(); if (isInbound) setRoute('compact'); };
  const focusGraph = () => requestAnimationFrame(() => graphHeading.current?.focus());
  const routeControl = <label>Vista del recorrido<select value={route} onChange={event => {
    const next = event.target.value as RouteDetail;
    if (next === 'overview') clearRoute();
    else clearTrace();
    setRoute(next);
  }}>
    {routes.filter(([key]) => isInbound || key !== 'compact').map(([key, label]) => <option key={key} value={key}>{label}</option>)}
  </select></label>;

  const orderedMetrics = !isInbound ? metrics.slice(1) : [
    ...inboundRankingMetrics,
    ...(rankingDetail ? metrics.slice(1).filter(([label]) => !primaryRankingColumns.some(column => column === label)) : []),
  ];
  const rowLimit = isInbound ? 5 : 10;
  const ranking = <section className="pipeline-analysis-ranking" aria-label={isInbound ? 'Ranking Inbound' : 'Conversión por segmento'}>
    <h3 className="pulse-h2">{isInbound && breakdown === 'ad' ? 'Ranking de anuncios' : 'Conversión por segmento'}</h3>
    {isInbound && <p className="pipeline-analysis-note">
      {number.format(rankingDeals.length)} deals en la comparación{adRanking && ' con anuncio identificado'}. Los resultados se calculan sobre los deals de cada fila.
      {activeLabel && ' El filtro de ruta solo afecta el Sankey.'}
    </p>}
    <div className="pipeline-analysis-filters">
      <label>Comparar por<select value={breakdown} onChange={event => { setBreakdown(event.target.value as Breakdown); dismissRoute(); setExpanded(false); }}>
        {Object.entries(breakdowns).filter(([key]) => isInbound || key !== 'format').map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label>Ordenar por<select value={rankMetric} onChange={event => { const metric = event.target.value as typeof rankMetric; setRankMetric(metric); if (metric === 'Deals') setRankByRate(false); }}>
        {(isInbound ? [metrics[0], ...orderedMetrics] : metrics).map(([label]) => <option key={label}>{label}</option>)}</select></label>
      <label>Medida<select disabled={rankMetric === 'Deals'} value={rankByRate ? 'rate' : 'count'} onChange={event => setRankByRate(event.target.value === 'rate')}>
        <option value="count">Cantidad</option><option value="rate">Porcentaje de la cohorte</option>
      </select></label>
    </div>
    {buckets.length ? <div className="pipeline-analysis-scroll" tabIndex={0} role="region" aria-label="Tabla de conversión desplazable horizontalmente">
      <table className="pipeline-analysis-table" data-inbound-ranking={isInbound || undefined}>
        <thead><tr><th scope="col">{groupLabel}{axes.some(axis => axis === breakdown) && <DiioSource />}</th><th scope="col">Deals</th>{orderedMetrics.map(([name]) => <th scope="col" key={name}>{isInbound && name === 'Llegaron a E8' ? 'Llegaron a servicio (E8)' : name}</th>)}</tr></thead>
        <tbody>{buckets.slice(0, expanded ? undefined : rowLimit).map(({ key, name, detail, rows, counts }) => <tr key={key} data-active={focus === key}>
          <th scope="row"><button className="pipeline-analysis-row" type="button" aria-pressed={focus === key}
            aria-label={isInbound ? `Ver ruta de ${name}${rows[0]?.adId && breakdown === 'ad' ? ` · ID ${rows[0].adId}` : ''}` : undefined}
            onClick={() => {
              if (focus === key) { dismissRoute(); return; }
              clearTrace(); setFocus(key); setRoute('summary'); if (isInbound) focusGraph();
            }}>{name}</button>{detail && <small>{detail}</small>}</th>
          <td><button className="pipeline-analysis-row" type="button" onClick={event => open(name, rows, event.currentTarget)}>{number.format(rows.length)}</button></td>
          {orderedMetrics.map(([label, test]) => {
            const count = counts.get(label) ?? 0;
            return <td key={label}>
              {count ? <button className="pipeline-analysis-row" type="button" aria-label={`${name} · ${label} · ${count} de ${rows.length} deals`}
                onClick={event => open(`${name} · ${label}`, rows.filter(test), event.currentTarget)}>
                {number.format(count)} <small>{isInbound ? `de ${number.format(rows.length)} · ` : ''}{percent.format(count / rows.length)}</small>
              </button> : <><span>0</span>{isInbound && <small>de {number.format(rows.length)} · 0%</small>}</>}
            </td>;
          })}
        </tr>)}</tbody>
      </table>
    </div> : isInbound && <p className="pipeline-analysis-note">{adRanking ? 'No hay deals con anuncio identificado en estos filtros.' : 'No hay deals para comparar en estos filtros.'}</p>}
    {(buckets.length > rowLimit || (isInbound && buckets.length > 0)) && <div className="pipeline-analysis-ranking-actions">
      {buckets.length > rowLimit && <button type="button" className="tab" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Ver menos' : `Ver los ${buckets.length} grupos`}</button>}
      {isInbound && buckets.length > 0 && <button type="button" className="tab" aria-expanded={rankingDetail} onClick={() => {
        if (rankingDetail && rankMetric !== 'Deals' && !primaryRankingColumns.some(column => column === rankMetric)) {
          setRankMetric('Deals'); setRankByRate(false);
        }
        setRankingDetail(!rankingDetail);
      }}>{rankingDetail ? 'Ver métricas principales' : 'Ver más métricas'}</button>}
    </div>}
  </section>;

  const methodology = <details className="pipeline-analysis-methodology"><summary>Cómo se calculan las conversiones</summary>
    <p>Se cuenta un deal por ID y el período usa su fecha de creación.{!overview && ' Los porcentajes incluyen los deals abiertos en la base de cada fila.'}</p>
    {overview ? <p>Ganado (E6) exige la etapa de firma registrada. Los hitos conservan el registro histórico disponible. Estado actual muestra la situación de cada negocio hoy. El filtro Outbound exige Negocio Inbound = No, fuente Prospección SDR y tipo Oportunidad. KAM, AE y CS agrupan fuentes de creación del CRM.</p> : <p>Ganados cuenta cualquier etapa ganada registrada. Llegaron a E8 cuenta la etapa de inicio de servicio registrada. Un deal puede registrar un ganado histórico y una pérdida. Churn tras E8 requiere ambas fechas en ese orden y Churn como etapa actual.</p>}
    {!overview && <p>En Inbound, el ID de Meta procede del primer enlace rastreado del contacto asociado antes o al crear el deal. Nombre y formato se cruzan por ID exacto. En Outbound, el rol usa las etiquetas del contacto asociado, con prioridad para los marcados como Key Contact.</p>}
  </details>;
  return <section className="pipeline-analysis" aria-label="Sankey de pipeline comercial">
    <div className="pipeline-analysis-controls">
      <div className="tabs" role="group" aria-label="Origen de adquisición">
        {views.map(([key, label]) => <button type="button" className="tab" key={key} aria-pressed={view === key} data-active={view === key}
          onClick={() => { if (key === view) return; setView(key); if (!overview) setRoute(key === 'Inbound' ? 'compact' : 'summary'); setSourceGroup(''); setSource(null); setIndustry(null); setCaseFilter(""); setBreakdown(key === 'Inbound' ? 'ad' : 'industry'); setRankMetric(key === 'Inbound' ? 'Deals' : 'Ganados'); setRankByRate(false); resetGroup(); }}>{label}</button>)}
      </div>
      <div className="pipeline-analysis-filters">
        <label>Grupo de fuente<select value={sourceGroup} onChange={event => {
          setSourceGroup(event.target.value); setSource(null); setIndustry(null); setCaseFilter(""); resetGroup();
        }}><option value="">Todos los grupos</option>{['KAM', 'AE', 'CS'].map(group => <option key={group}>{group}</option>)}</select></label>
        <label>Fuente de creación<select value={source === null ? '' : `source:${source}`} onChange={event => {
          const value = event.target.value;
          setSource(value ? value.slice(7) : null); setIndustry(null); setCaseFilter(""); resetGroup();
        }}><option value="">Todas las fuentes</option>{sources.map(([value, label]) => <option key={value} value={`source:${value}`}>{label}</option>)}</select></label>
        <label>Industria<select value={industry ?? ''} onChange={event => { setIndustry(event.target.value || null); setCaseFilter(""); resetGroup(); }}>
          <option value="">Todas las industrias</option>{industries.map(value => <option key={value}>{value}</option>)}</select></label>
        <CaseFilter deals={byIndustry} value={caseFilter} onChange={value => { setCaseFilter(value); resetGroup(); }} />
        {!inboundDetail && routeControl}
      </div>
    </div>
    {overview && <PipelineTimeControl {...timeControl} />}
    <div className="pipeline-analysis-meta">
      <span>{selectedDates ? 'Cohorte por fecha de creación' : `${rangeLabel} por fecha de creación`} · {number.format(inboundDetail ? scoped.length : deals.length)} deals · {formatDate.format(new Date(report.readAt))}</span>

      {inboundDetail && <a href={hubSpotAdsUrl} target="_blank" rel="noreferrer">Anuncios en HubSpot ↗</a>}
    </div>
    {inboundDetail && <>
      <dl className="pipeline-analysis-coverage" aria-label="Cobertura Inbound de la cohorte filtrada">
        <div><dt>Deals inbound</dt><dd>{number.format(scoped.length)}</dd></div>
        <div><dt>Con anuncio identificado</dt><dd>{number.format(coverage.tracked.length)}{scoped.length > 0 && <small>{percent.format(coverage.tracked.length / scoped.length)} del total</small>}</dd></div>
        <div><dt>Sin anuncio rastreado</dt><dd>{number.format(coverage.untracked)}</dd></div>
        {coverage.pending > 0 && <div><dt>Lectura de contactos pendiente</dt><dd>{number.format(coverage.pending)}</dd></div>}
      </dl>
      {coverage.tracked.length > 0 && <p className="pipeline-analysis-note">
        {number.format(coverage.named)} de {number.format(coverage.tracked.length)} con nombre · {number.format(coverage.formatted)} de {number.format(coverage.tracked.length)} con formato verificado.
      </p>}
      {ranking}
      <div className="pipeline-analysis-graph-heading">
        <h3 ref={graphHeading} tabIndex={-1} className="pulse-h2">Recorrido del pipeline</h3>
        <div className="pipeline-analysis-filters">{routeControl}</div>
      </div>
    </>}
    {activeLabel && <div className="pipeline-analysis-route" aria-live="polite">
      <strong>Ruta de {activeLabel}</strong>
      <span>{number.format(deals.length)} deals de esta ruta · {number.format(deals.filter(wasWon).length)} ganados · {number.format(deals.filter(wasInService).length)} llegaron a E8</span>
      <button type="button" className="tab" onClick={event => open(`Ruta de ${activeLabel}`, deals, event.currentTarget)}>Ver deals de esta ruta</button>
      <button type="button" className="tab" onClick={dismissRoute}>Quitar filtro de ruta</button>
    </div>}
    {overview && <p className="pipeline-analysis-note">
      HubSpot se lee por deal. Una reunión puede quedar en otro deal de la misma empresa.
    </p>}
    {deals.length > 0 || showEmptyMilestones ? <>
      <p className="pipeline-analysis-note">
        Tendencia {cadence} de negocios por fecha de creación{overview ? ' o de entrada registrada para hitos y pérdidas' : ''}.
        {' '}La línea usa períodos completos y el número muestra la cohorte seleccionada.
      </p>
      <div className="pipeline-analysis-controls">
        <label className="diio-case-filter"><span>Columna Diio<DiioSource /></span>
          <select value={diioAxis} onChange={event => { clearTrace(); setDiioAxis(event.target.value as Axis | ''); }}>
            <option value="">Sin columna adicional</option>
            {axes.map(key => <option key={key} value={key}>{analysisLabels[key]}</option>)}
          </select>
        </label>
        {diioAxis && <small>Datos actuales · una combinación por negocio</small>}
        <SankeyOrderControl columns={columnOrder.order.map(key => ({ key, label: meetingLabels[key]?.short ?? key }))}
          onOrder={columnOrder.setOrder} onReset={columnOrder.resetOrder} />
        {customOrder && <p className="pipeline-analysis-note">Orden visual personalizado. Los flujos agrupan negocios según las columnas elegidas.</p>}
      </div>
      {deals.length === 0 ? <p className="pipeline-analysis-note">Esta cohorte tiene 0 deals para los filtros seleccionados.</p> :
      <p className="pipeline-analysis-note">{addPath
        ? 'Selecciona una barra o un flujo para empezar otro recorrido.'
        : trace
          ? 'Selecciona otra barra para acotar la ruta. Repite el clic para quitarla.'
          : 'Selecciona una barra o un flujo para iluminar el recorrido de sus deals.'}</p>}
      {trace && <div className="pipeline-analysis-route pipeline-analysis-trace-controls">
        <strong role="status">{number.format(tracedDeals.length)} deals resaltados · {number.format(tracedDeals.filter(overview ? reachedStage6 : wasWon).length)} {overview ? 'ganados en E6' : 'ganados'} · {number.format(tracedDeals.filter(wasInService).length)} llegaron a servicio</strong>
        <div className="pipeline-analysis-trace-actions">
          <button type="button" className="tab" disabled={!tracedDeals.length} onClick={event => open('Deals del recorrido resaltado', tracedDeals, event.currentTarget)}>Ver negocios</button>
          <button type="button" className="tab" aria-pressed={addPath} onClick={() => setAddPath(!addPath)}>{addPath ? 'Cancelar nuevo camino' : 'Añadir otro camino'}</button>
          {compact && <button type="button" className="tab" onClick={() => setRoute('summary')}>Recorrido completo</button>}
          <button type="button" className="tab" onClick={clearTrace}>Limpiar ruta</button>
        </div>
        <ul aria-label="Caminos resaltados">
          {orderedPaths.map((path, index) => {
            const label = path.map(point => point.label).join(' · ');
            return <li key={index}>
              {path.map(point => <button key={point.key} type="button" className="tab"
                aria-label={`Quitar ${point.label}`} onClick={() => {
                  setPaths(previous => previous.map((route, i) => i === index
                    ? route.filter(item => item.key !== point.key) : route).filter(route => route.length));
                  setAddPath(false);
                }}>{point.label} ×</button>)}
              {!pipelineTraceIds([path]).size && <span>Sin coincidencias</span>}
              {paths.length > 1 && <button type="button" className="tab" aria-label={`Quitar camino ${index + 1}: ${label}`}
                onClick={() => { setPaths(paths.filter((_, position) => position !== index)); setAddPath(false); }}>×</button>}
            </li>;
          })}
        </ul>
      </div>}
      <div className="pipeline-analysis-scroll pipeline-analysis-viewport" role="region" tabIndex={0} aria-label="Sankey desplazable horizontalmente"
        onKeyDown={event => { if (event.key === 'Escape' && trace) { event.preventDefault(); clearTrace(); } }}>
        <div className="pipeline-analysis-flow" style={{ minWidth: width }}>
          <div className="pipeline-analysis-columns" style={{ gridTemplateColumns: columnWidths.map(value => `${100 * value / width}%`).join(' ') }}>
            {graph.columns.map(column => {
              const meeting = meetingLabels[column.title];
              return <span key={column.title} title={meeting?.evidence}>{meeting?.short ?? column.title}{diioAxis && column.title === analysisLabels[diioAxis] && <DiioSource />}</span>;
            })}
          </div>
          <svg viewBox={`0 0 ${width} ${graph.height}`} width="100%" style={{ display: 'block' }} aria-label="Flujos por hitos" data-tracing={Boolean(trace)}>
            {graph.links.map(link => {
              const { source: start, target, members } = link;
              const key = edgeKey(link);
              const title = linkLabel(link);
              const action = () => traceLink(link);
              return <path key={key} className="pipeline-analysis-link" role="button" tabIndex={0}
                data-tone={isInbound || overview ? flowTone(target.name) ?? flowTone(start.name) : undefined}
                data-muted={!isInbound && (start.name === 'Sin registro' || target.name === 'Sin registro')}
                aria-label={`${title} · ${members.length} deals`} aria-pressed={currentPath?.some(point => point.key === key) ?? false}
                d={ribbon(link)}
                onClick={action} onKeyDown={event => activate(event, action)}>
                <title>{title} · {members.length} deals</title>
              </path>;
            })}
            {trace?.links.map(link => <path key={edgeKey(link)} className="pipeline-analysis-traced-link"
              data-tone={flowTone(link.target.name) ?? flowTone(link.source.name)} d={ribbon(link)} aria-hidden="true" onClick={() => traceLink(link)}>
              <title>{linkLabel(link)}</title>
            </path>)}
            {graph.columns.flatMap((column, index) => column.nodes.map(node => {
              const x = columnX(index) + 11;
              const y = node.y + node.height / 2;
              const meeting = meetingLabels[column.title];
              const name = fullNodeLabel(column.title, node.name);
              const title = meeting ? (node.name === 'Sin registro' ? name : meeting.evidence) : `${column.title} · ${name}`;
              const isAd = inboundDetail && column.title === 'Anuncio rastreado';
              const display = meeting ? (node.name === 'Sin registro' ? meeting.missing : meeting.short)
                : node.name.startsWith('Anuncio Meta ') ? node.name.slice('Anuncio Meta '.length) : node.name;
              const label = isAd ? splitAdLabel(display) : overview ? splitOverviewLabel(display) : [display.length > 21 ? `${display.slice(0, 20)}…` : display];
              const first = node.members[0];
              const detail = isAd && first && node.key === adKey(first) ? adSubtitle(first) : '';
              const adId = isAd && detail ? first?.adId : null;
              const adInfo = adId && first ? ` · ${creativeFormat(first)} · ID ${adId}` : '';
              const key = JSON.stringify([column.title, node.key]);
              const tracedCount = trace?.counts.get(node) ?? 0;
              const selected = paths.some(path => path.some(point => point.key === key));
              const points = trendSeries.get(column.title)!(node, Boolean(trace));
              const trend = sankeyTrendSummary(points);
              const boxHeight = isAd ? 64 : 53;
              const labelY = y - (isAd ? 21 : 14) + (label.length > 1 ? -2 : 0);
              const countY = y + (detail ? 14 : 8);
              const hasMembers = node.members.length > 0;
              const action = () => {
                setPaths(previous => togglePipelineTraceNode(previous, {
                  key, label: name, depth: index, column: column.title, ids: new Set(node.members.map(deal => deal.id)),
                  historicalMatch: matchNode(index, node.members),
                }, addPath));
                setAddPath(false);
              };
              const countLabel = trace && tracedCount !== node.members.length
                ? `${number.format(tracedCount)} de ${number.format(node.members.length)}` : number.format(node.members.length);
              const routeHeight = tracedCount && node.height * tracedCount / node.members.length;
              return <g key={key} className="pipeline-analysis-node" role={hasMembers ? "button" : "img"} tabIndex={0} data-empty={!hasMembers}
                data-tone={isInbound || overview ? flowTone(node.name) : undefined} data-muted={!isInbound && node.name === 'Sin registro'}
                data-outside-trace={Boolean(trace && !tracedCount && !selected)} aria-pressed={hasMembers ? selected : undefined}
                aria-label={`${title}${adInfo} · ${countLabel} deals`}
                aria-description={trend}
                onClick={hasMembers ? action : undefined} onKeyDown={hasMembers ? event => activate(event, action) : undefined}>
                <title>{title}{adInfo} · {node.members.length} deals. {trend}</title>
                <rect x={x + 13} y={y - boxHeight / 2} width={isAd ? 252 : overview ? 106 : 136} height={boxHeight} rx="7" className="pipeline-analysis-label-bg" />
                {hasMembers && <rect className="pipeline-analysis-bar" x={x} y={node.y} width={13} height={Math.max(1, node.height)} rx="3"
                  fillOpacity={routeHeight > 0 && routeHeight < node.height ? .24 : undefined} />}
                {routeHeight > 0 && routeHeight < node.height && <rect className="pipeline-analysis-bar" x={x} y={y - routeHeight / 2} width={13} height={routeHeight} rx="3" />}
                <text x={x + 19} y={labelY}>{label.map((line, lineIndex) =>
                  <tspan key={lineIndex} x={x + 19} dy={lineIndex ? 11 : 0}>{line}</tspan>)}</text>
                {detail && <text x={x + 19} y={y + 3} className="pipeline-analysis-count">{detail}</text>}
                <text x={x + 19} y={countY} className="pipeline-analysis-count">{countLabel}{isAd ? ' deals' : ''}</text>
                <SankeyTrendLine points={points} x={x + 19} y={countY + 4} width={overview ? 85 : isAd ? 116 : 100} height={11} />
                {hasMembers && <rect className="sankey-bar-hit" x={x - 5} y={y - Math.max(node.height, 16) / 2} width="23"
                  height={Math.max(node.height, 16)} fill="transparent" pointerEvents="all" aria-hidden="true" />}
              </g>;
            }))}
          </svg>
        </div>
      </div>
      <p className="pipeline-analysis-note">
        {!overview && !isInbound && contactRead < deals.length && `${number.format(deals.length - contactRead)} deals con lectura de contactos pendiente. `}
        {report.undated > 0 && `${number.format(report.undated)} deals fuera de la cohorte por fecha de creación ausente o inválida.`}
      </p>
    </> : <p className="empty-state">No hay deals para estos filtros.{report.undated > 0 && ` Hay ${report.undated} registros con fecha de creación sin verificar en el alcance seleccionado.`}</p>}

    {overview && <PipelineFunnelReadout tiers={funnel} timeControl={timeControl} diagnosis={diagnosis} onOpen={open} />}
    {!overview && !isInbound && ranking}
    {methodology}

    <Dialog open={Boolean(drill)} onOpenChange={open => { if (!open) setDrill(null); }}>
      {drill && <DialogContent className="pipeline-analysis-dialog" onCloseAutoFocus={event => {
        const trigger = returnFocus.current;
        if (trigger?.isConnected && (trigger instanceof HTMLElement || trigger instanceof SVGElement)) { event.preventDefault(); trigger.focus(); }
      }}>
        <div className="pipeline-analysis-dialog-heading">
          <DialogTitle>{drill.title}</DialogTitle>
          <CopyDealLinksButton
            title="Copiar lista de deals"
            getDeals={() => drill.deals.map(deal => ({ name: deal.name, url: dealUrl(deal.id) }))}
          />
        </div>
        <DialogDescription>{number.format(drill.deals.length)} deals de la cohorte · {selectedDates ? `${selectedDates.start} – ${selectedDates.end}` : rangeLabel}</DialogDescription>
        <div className="pipeline-analysis-scroll" tabIndex={0} role="region" aria-label="Negocios incluidos">
          <table className="pipeline-analysis-table">
            <thead><tr>{['Deal', 'Casos de uso', 'Industria', 'Fuente', 'Etapa actual', 'Tipo', 'Anuncio / rol'].map(name => <th scope="col" key={name}>{name}{name === 'Casos de uso' && <DiioSource />}</th>)}</tr></thead>
            <tbody>{drill.deals.map(deal => <tr key={deal.id}>
              <th scope="row"><a href={dealUrl(deal.id)} target="_blank" rel="noreferrer">{deal.name} ↗</a></th>
              <td>{caseCombination(deal)} <DiioDetail id={deal.id} name={deal.name} /></td><td>{deal.industry}</td><td>{deal.sourceLabel}</td><td>{STAGES[deal.stage as StageId] ?? 'Etapa sin clasificar'}</td>
              <td>{deal.dealType}</td><td>{deal.motion === 'Inbound' ? adLabel(deal) : deal.role}{deal.creative && <small>{creativeFormat(deal)} · {deal.adId}</small>}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </DialogContent>}
    </Dialog>
  </section>;
}

function activate(event: KeyboardEvent, action: () => void) {
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); action(); }
}
