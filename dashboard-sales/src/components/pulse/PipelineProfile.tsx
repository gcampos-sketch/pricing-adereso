import { icpScoreValue } from '@/lib/loss-prior-score';
import { DiioSource } from './DiioSource';
import { DiioDetail } from './DiioDetail';
import { CaseFilter } from './UseCases';
import { matchesCase, caseCombination } from '@/lib/diio-use-cases';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { layoutPipelineFlow } from '@/lib/pipeline-analysis';
import { layoutPipelineTrace, toggleProfilePoint, profileRouteMembers } from '@/lib/pipeline-trace';
import { getPipelineProfile } from '@/lib/pipeline-profile.functions';
import { getMeetingMetrics } from '@/lib/pulse.functions';
import {
  defaultProfileIntermediates, missingProduct, pipelineProductRanking, productCombination, profileBusinessType,
  profileFlowColumns, profileIcpFit, profileIntermediateChoices, profileIntermediateKeys, profileIntermediateTitles, profileStatus, scopePipelineProfile,
  type PipelineProfileDeal, type PipelineProfileReport, type ProfileCohort, type ProfileFlowColumn, type ProfileIntermediate,
} from '@/lib/pipeline-profile';
import type { MeetingEvent, MeetingReport } from '@/lib/meeting-metrics';
import type { RoleFilter } from '@/lib/owner-roles';
import { profileMoneyStats, profileMrrClusters, profileProductQuantities, profileQuantityFields, profileQuantityKeys, type MrrCluster } from '@/lib/pipeline-profile-pricing';
import { SankeyColumnList, useSankeyColumnOrder } from './SankeyColumnOrder';
import { pipelineLocalDay } from '@/lib/pipeline-cohorts';
import { sankeyNodeTrend, sankeyTrendBins, sankeyTrendQuarters, sankeyTrendSummary } from '@/lib/sankey-trends';
import { SankeyTrendLine } from './SankeyTrendLine';
import './PipelineProfile.css';

const number = new Intl.NumberFormat('es-CL');
const quantityNumber = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 4 });
const date = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeZone: 'America/Coyhaique' });
const segmentLabels: Record<string, string> = { inbound: 'Inbound', outbound: 'Outbound', upsell: 'Upsell', crossSell: 'Cross sell' };
const cohorts = [['entered', 'Ingresos al pipeline'], ['meetings', 'Negocios con reunión']] as const;
const emptyMeetings: MeetingEvent[] = [];
const dimensionStorage = 'adereso_pipeline_profile_intermediates_v1';
const axis: Record<ProfileFlowColumn['key'], { width: number; color: string }> = {
  type: { width: 166, color: '#9e94f8' },
  channels: { width: 198, color: '#a99ce5' },
  volume: { width: 184, color: '#71c9cc' },
  spiced: { width: 178, color: '#91b5de' },
  kpi: { width: 186, color: '#d8bd6f' },
  cases: { width: 218, color: '#65c7af' },
  industry: { width: 174, color: '#8daeff' },
  icpFit: { width: 158, color: '#9fc99c' },
  icpScore: { width: 172, color: '#b6a3ed' },
  size: { width: 172, color: '#71c9cc' },
  status: { width: 152, color: '#8bcaa9' },
  mrr: { width: 180, color: '#e89aa3' },
  products: { width: 226, color: '#e3b77f' },
};

type ProfileScope = { owner: string; role: RoleFilter; periods: string[]; rangeLabel: string; segment: string; readAt: string };
type Drill = { title: string; deals: PipelineProfileDeal[] };
type TraceSelection = { column: ProfileFlowColumn['key']; key: string };

function money(amount: number | null, currency: string | null) {
  if (amount === null) return 'Sin dato';
  return currency ? `${currency} ${quantityNumber.format(amount)}` : `${quantityNumber.format(amount)} · sin moneda`;
}

function mrrClusterLabel(cluster: MrrCluster) {
  if (cluster.kind === 'unknown') return 'Sin MRR registrado';
  if (cluster.kind === 'no-currency') return 'MRR sin moneda';
  if (cluster.kind === 'zero') return `${cluster.currency} 0`;
  const min = quantityNumber.format(cluster.min ?? 0);
  const max = quantityNumber.format(cluster.max ?? Infinity);
  if (!Number.isFinite(cluster.max)) return `${cluster.currency} ${min}+`;
  if (cluster.min === 0) return `${cluster.currency} >0 a <${max}`;
  return `${cluster.currency} ${min} a <${max}`;
}

function readIntermediates(): readonly ProfileIntermediate[] {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(dimensionStorage) ?? 'null');
    if (Array.isArray(value)) return profileIntermediateChoices.flatMap(([key]) => value.includes(key) ? [key] : []);
  } catch { /* The chart still works if browser storage is unavailable. */ }
  return defaultProfileIntermediates;
}

export function PipelineProfile({ owner, role, periods, rangeLabel, segment, readAt }: ProfileScope) {
  const [basis, setBasis] = useState<ProfileCohort>('entered');
  const [intermediates, setIntermediates] = useState(readIntermediates);
  const updateIntermediates = (next: readonly ProfileIntermediate[]) => {
    setIntermediates(next);
    try { sessionStorage.setItem(dimensionStorage, JSON.stringify(next)); } catch { /* Keeps the in-memory selection. */ }
  };
  const profile = useQuery({
    queryKey: ['pipeline-profile', owner, role, readAt],
    queryFn: async () => JSON.parse(await getPipelineProfile({ data: { owner, role } })) as PipelineProfileReport,
    staleTime: 90_000,
    retry: false,
  });
  const meetings = useQuery({
    queryKey: ['pipeline-profile-meetings', role, readAt],
    queryFn: () => getMeetingMetrics({ data: { role } }),
    enabled: basis === 'meetings',
    staleTime: 90_000,
    retry: false,
  });
  const meetingsFailed = basis === 'meetings' && meetings.isError;
  const pending = profile.isPending || (basis === 'meetings' && meetings.isPending);

  return <section className="pipeline-profile" aria-label="Perfil e ICP">
    <div className="pipeline-profile-cohort">
      <div className="tabs" role="group" aria-label="Fecha del período">
        {cohorts.map(([key, label]) => <button key={key} type="button" className="tab" data-active={basis === key}
          aria-pressed={basis === key} onClick={() => setBasis(key)}>{label}</button>)}
      </div>
      <span>{rangeLabel} · {basis === 'meetings' ? 'Fecha de la reunión' : 'Primera entrada registrada a E0 o E1'}</span>
    </div>
    {profile.isError || meetingsFailed ? <div className="empty-state" role="alert">
      {profile.isError ? 'No se pudo leer el pipeline de HubSpot.' : 'No se pudo leer el registro de reuniones.'}{' '}
      <button type="button" className="tab" onClick={() => {
        if (profile.isError) void profile.refetch();
        if (meetingsFailed) void meetings.refetch();
      }}>Reintentar</button>
    </div> : pending || !profile.data ? <p className="empty-state" role="status">Cargando negocios{basis === 'meetings' ? ' y reuniones vinculadas' : ''}…</p>
      : <ProfileAnalysis key={JSON.stringify([owner, role, periods, segment, basis, profile.data.readAt, meetings.data?.fetchedAt])}
          report={profile.data} meetingReport={basis === 'meetings' ? meetings.data : undefined}
          periods={periods} segment={segment} basis={basis}
          intermediates={intermediates} onIntermediates={updateIntermediates} />}
  </section>;
}

function ProfileAnalysis({ report, meetingReport, periods, segment, basis, intermediates, onIntermediates }: {
  report: PipelineProfileReport;
  meetingReport: MeetingReport | undefined;
  periods: string[];
  segment: string;
  basis: ProfileCohort;
  intermediates: readonly ProfileIntermediate[];
  onIntermediates: (selection: readonly ProfileIntermediate[]) => void;
}) {
  const [caseFilter, setCaseFilter] = useState("");
  const [clusterKey, setClusterKey] = useState('all');
  const [drill, setDrill] = useState<Drill | null>(null);
  const [selection, setSelection] = useState<TraceSelection[]>([]);
  const origin = useRef<Element | null>(null);
  const chartViewport = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const bySegment = useMemo(() => report.deals.filter(deal =>
    !segmentLabels[segment] || deal.segment === segmentLabels[segment],
  ), [report, segment]);
  const population = useMemo(() => bySegment.filter(deal => matchesCase(deal, caseFilter)), [bySegment, caseFilter]);
  const scope = useMemo(() => scopePipelineProfile(population, meetingReport?.events ?? emptyMeetings, periods,
    Math.max(Date.parse(report.readAt), Date.parse(meetingReport?.fetchedAt ?? report.readAt)), basis,
  ), [population, meetingReport, periods, report.readAt, basis]);
  const clusters = useMemo(() => profileMrrClusters(scope.deals), [scope.deals]);
  const cluster = clusters.find(item => item.key === clusterKey);
  const deals = cluster?.deals ?? scope.deals;
  const mrrByDeal = useMemo(() => new Map(profileMrrClusters(population, scope.deals).flatMap(group => {
    const dimension = { key: group.key, label: mrrClusterLabel(group) };
    return group.deals.map(deal => [deal.id, dimension] as const);
  })), [population, scope.deals]);
  const dimensions = useSankeyColumnOrder('profile', profileIntermediateKeys);
  const columns = useMemo(() => profileFlowColumns(dimensions.order.filter(key => intermediates.includes(key)), mrrByDeal),
    [dimensions.order, intermediates, mrrByDeal]);
  const graph = useMemo(() => layoutPipelineFlow(deals, columns, false, true, 47), [deals, columns]);
  const anchors = useMemo(() => columns.flatMap((column, depth) => {
    const point = selection.find(item => item.column === column.key);
    if (!point) return [];
    const node = graph.columns[depth]?.nodes.find(item => item.key === point.key);
    return node ? [{ node, column, point }] : [];
  }), [columns, graph, selection]);
  const route = useMemo(() => profileRouteMembers(anchors.map(item => item.node)), [anchors]);
  const trace = useMemo(() => anchors.length ? layoutPipelineTrace(graph,
    new Set(route.map(deal => deal.id))) : null, [anchors, graph, route]);
  const togglePoint = (point: TraceSelection) => setSelection(current => toggleProfilePoint(current, point));
  const visibleLinks = trace ? trace.links.map(({ matched, ...link }) => ({ ...link, members: matched })) : graph.links;
  const historical = useMemo(() => {
    const { bins, cadence } = sankeyTrendBins({ periods, readDay: pipelineLocalDay(meetingReport?.fetchedAt ?? report.readAt) });
    const history = scopePipelineProfile(population, meetingReport?.events ?? emptyMeetings, sankeyTrendQuarters(bins),
      Math.max(Date.parse(report.readAt), Date.parse(meetingReport?.fetchedAt ?? report.readAt)), basis);
    const observations = history.deals.flatMap(row => {
      if (cluster && mrrByDeal.get(row.id)?.key !== cluster.key) return [];
      const days = basis === 'meetings' ? (history.meetingsByDeal.get(row.id) ?? []).map(event => event.date)
        : row.enteredAt ? [pipelineLocalDay(row.enteredAt)] : [];
      return [{ id: row.id, row, days }];
    });
    const observedDays = basis === 'meetings' ? (meetingReport?.events ?? emptyMeetings).map(event => event.date) : undefined;
    const options = observedDays ? { observedDays } : {};
    const series = columns.map(column => sankeyNodeTrend(bins, observations, column.value, options));
    return { cadence, series, bins, observations, options };
  }, [basis, cluster, columns, meetingReport, mrrByDeal, periods, population, report.readAt]);
  const routeSeries = useMemo(() => {
    if (!anchors.length) return null;
    const filters = anchors.map(({ node, column }) => ({ column, values: new Set(node.members.map(column.value)) }));
    const observations = historical.observations.filter(({ row }) =>
      filters.every(({ column, values }) => values.has(column.value(row))));
    return columns.map(column => sankeyNodeTrend(historical.bins, observations, column.value, historical.options));
  }, [anchors, columns, historical]);
  const minWidth = columns.reduce((sum, column) => sum + axis[column.key].width, 0);
  const chartWidth = Math.max(minWidth, viewportWidth);
  const extraWidth = (chartWidth - minWidth) / (columns.length - 1);
  const columnWidths = columns.map((column, index) => axis[column.key].width + (index === columns.length - 1 ? 0 : extraWidth));
  const columnX = columnWidths.map((_, index) => 14 + columnWidths.slice(0, index).reduce((total, width) => total + width, 0));
  type Link = (typeof graph.links)[number];
  const linkKey = ({ depth, source, target }: Link) => JSON.stringify([depth, source.key, target.key]);
  const ribbon = ({ depth, width, y1, y2 }: Link) => {
    const start = columnX[depth]! + 9;
    const end = columnX[depth + 1]!;
    const center = (start + end) / 2;
    return `M${start},${y1} C${center},${y1} ${center},${y2} ${end},${y2} L${end},${y2 + width} C${center},${y2 + width} ${center},${y1 + width} ${start},${y1 + width} Z`;
  };
  const changeCluster = (key: string) => {
    if (key !== clusterKey) setSelection([]);
    setClusterKey(key);
  };
  const changeIntermediates = (next: readonly ProfileIntermediate[]) => {
    setSelection(current => current.filter(({ column }) =>
      column === 'type' || column === 'products' || next.includes(column)));
    onIntermediates(next);
  };
  const hasDeals = deals.length > 0;
  useEffect(() => {
    const viewport = chartViewport.current;
    if (!viewport) return;
    const measure = () => setViewportWidth(viewport.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [hasDeals]);
  const products = useMemo(() => pipelineProductRanking(deals), [deals]);
  const priced = useMemo(() => profileMoneyStats(deals), [deals]);
  const pricedCount = priced.reduce((total, row) => total + row.known, 0);
  const missing = deals.filter(deal => !deal.products.length);
  const meetingCount = new Set(deals.flatMap(deal => (scope.meetingsByDeal.get(deal.id) ?? []).map(event => event.id))).size;
  const opportunities = deals.filter(deal => profileBusinessType(deal) === 'opportunity');
  const upsells = deals.filter(deal => profileBusinessType(deal) === 'upsell');
  const open = (title: string, rows: PipelineProfileDeal[], trigger: Element) => {
    origin.current = trigger;
    setDrill({ title, deals: rows });
  };
  const activate = (event: KeyboardEvent<SVGElement>, action: () => void) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    action();
  };

  return <>
    <CaseFilter deals={bySegment} value={caseFilter} onChange={value => {
      setCaseFilter(value); setSelection([]); setClusterKey('all'); setDrill(null);
    }} />
    {clusters.length > 0 && <section className="pipeline-profile-clusters" aria-labelledby="pipeline-profile-mrr">
      <h3 id="pipeline-profile-mrr">Rangos de MRR por negocio</h3>
      <div role="group" aria-labelledby="pipeline-profile-mrr">
        <button type="button" aria-pressed={!cluster} onClick={() => changeCluster('all')}>
          Todos <small>{number.format(scope.deals.length)}</small>
        </button>
        {clusters.map(item => <button key={item.key} type="button" aria-pressed={item === cluster}
          onClick={() => changeCluster(item === cluster ? 'all' : item.key)}>
          {mrrClusterLabel(item)} <small>{number.format(item.deals.length)}</small>
        </button>)}
      </div>
    </section>}
    <div className="pipeline-profile-metrics">
      <button type="button" onClick={event => open('Negocios del período', deals, event.currentTarget)} disabled={!deals.length}>
        <strong>{number.format(deals.length)}</strong><span>Negocios únicos</span>
      </button>
      {basis === 'meetings' && <div><strong>{number.format(meetingCount)}</strong><span>Reuniones vinculadas</span></div>}
      <button type="button" onClick={event => open('Oportunidades', opportunities, event.currentTarget)} disabled={!opportunities.length}>
        <strong>{number.format(opportunities.length)}</strong><span>Oportunidades</span>
      </button>
      <button type="button" onClick={event => open('Upsell', upsells, event.currentTarget)} disabled={!upsells.length}>
        <strong>{number.format(upsells.length)}</strong><span>Upsell</span>
      </button>
      <div className="pipeline-profile-mrr-metric">
        {priced.length ? priced.map(row => <strong key={row.currency}>{money(row.total, row.currency)}</strong>) : <strong>—</strong>}
        <span>MRR registrado · {number.format(pricedCount)} de {number.format(deals.length)} negocios</span>
      </div>
    </div>
    <p className="pipeline-profile-note">
      {meetingReport && (meetingReport.source === 'diio-hubspot'
        ? `Edición Diio + HubSpot del ${date.format(Date.parse(meetingReport.fetchedAt))}. `
        : 'Cobertura parcial de reuniones según el historial disponible en HubSpot. ')}
      {meetingReport?.source === 'diio-hubspot' && (!meetingReport.complete || meetingReport.unresolved > 0) && 'La cobertura de reuniones es parcial. '}
      {basis === 'meetings' && 'Se incluyen reuniones con un negocio vinculado en este alcance. '}
      Casos de uso, industria, tamaño, ICP, etapa y productos reflejan los datos actuales del negocio.
    </p>
    {deals.length ? <>
      <section className="pipeline-profile-panel" aria-labelledby="pipeline-profile-chart">
        <div className="pipeline-profile-panel-heading">
          <div className="pipeline-profile-chart-heading">
            <h3 id="pipeline-profile-chart">Flujo de negocios</h3>
            <Popover>
              <PopoverTrigger className="pipeline-profile-dimension-trigger" type="button">
                Variables intermedias <small>{intermediates.length}</small><ChevronDown size={14} aria-hidden="true" />
              </PopoverTrigger>
              <PopoverContent align="end" focusBackdrop={false} className="sankey-order-popover" aria-label="Variables intermedias">
                <SankeyColumnList columns={dimensions.order.map(key => ({
                  key, label: profileIntermediateTitles[key], checked: intermediates.includes(key),
                }))} onOrder={dimensions.setOrder} onToggle={(key, checked) => {
                  changeIntermediates(checked ? [...intermediates, key] : intermediates.filter(item => item !== key));
                }} />
                <div className="sankey-order-actions">
                  <button type="button" disabled={!intermediates.length} onClick={() => changeIntermediates([])}>Quitar todas</button>
                  <button type="button" onClick={() => { dimensions.resetOrder(); changeIntermediates(defaultProfileIntermediates); }}>Restablecer</button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
          <p>El ancho representa negocios únicos. La curva {historical.cadence} cuenta negocios por {basis === 'meetings' ? 'fecha de reunión registrada' : 'primera entrada a E0/E1'} en períodos completos, agrupados por sus datos actuales.</p>
          <div className="pipeline-profile-route-controls">
            {anchors.map(({ node, column, point }) =>
              <button type="button" className="profile-route-chip" key={column.key}
                aria-label={`Quitar ${column.title} · ${node.name}`} title={column.title}
                onClick={() => togglePoint(point)}>{node.name} <span aria-hidden="true">×</span></button>)}
            <p role="status">{!trace ? 'Selecciona barras para seguir un recorrido en ambas direcciones.'
              : route.length ? <strong>{number.format(route.length)} {route.length === 1 ? 'negocio' : 'negocios'}</strong>
              : 'Sin coincidencias. Cambia o quita una selección.'}</p>
            {trace && <>
              {route.length > 0 && <button type="button" onClick={event =>
                open(anchors.map(item => item.node.name).join(' → '), route, event.currentTarget)}>Ver negocios</button>}
              <button type="button" onClick={() => {
                chartViewport.current?.focus({ preventScroll: true });
                setSelection([]);
              }}>Limpiar ruta</button>
            </>}
            <a href="#pipeline-profile-products">Ver productos y cantidades</a>
          </div>
        </div>
        <div ref={chartViewport} className="pipeline-profile-scroll pipeline-profile-viewport" tabIndex={0} role="region" aria-label="Sankey desplazable horizontalmente"
          onKeyDown={event => { if (event.key === 'Escape' && trace) { event.preventDefault(); setSelection([]); } }}>
          <div className="pipeline-profile-chart" style={{ minWidth: chartWidth }}>
            <div className="pipeline-profile-columns" style={{ gridTemplateColumns: columnWidths.map(width => `${100 * width / chartWidth}%`).join(' ') }}>
              {graph.columns.map((column, index) => <span key={column.title}>{column.title}
                {['cases', 'channels', 'volume', 'spiced', 'kpi'].includes(columns[index]!.key) && <DiioSource />}</span>)}
            </div>
            <svg viewBox={`0 0 ${chartWidth} ${graph.height}`} width="100%" data-tracing={Boolean(trace)} aria-label={`Flujo de negocios · ${columns.map(column => column.title).join(' → ')}`}>
              {trace && graph.links.map(link => <path key={linkKey(link)} className="pipeline-profile-route-backdrop"
                d={ribbon(link)} fill={axis[columns[link.depth]!.key].color} aria-hidden="true" />)}
              {visibleLinks.map(link => {
                const { depth, source, target, members } = link;
                const key = linkKey(link);
                const title = `${source.name} → ${target.name}`;
                const quantity = `${number.format(members.length)} ${members.length === 1 ? 'negocio' : 'negocios'}`;
                return <path key={key} className="pipeline-profile-link"
                  d={ribbon(link)} fill={axis[columns[depth]!.key].color} role="button" tabIndex={0} aria-haspopup="dialog"
                  aria-label={`${title} · ${quantity}`}
                  onClick={event => open(title, members, event.currentTarget)}
                  onKeyDown={event => activate(event, () => open(title, members, event.currentTarget))}>
                  <title>{title} · {quantity}</title>
                </path>;
              })}
              {graph.columns.flatMap((column, index) => column.nodes.map(node => {
                const axisKey = columns[index]!.key;
                const y = node.y + node.height / 2;
                const max = axisKey === 'products' ? 28 : 21;
                const name = node.name.length > max ? `${node.name.slice(0, max - 1)}…` : node.name;
                const title = `${column.title} · ${node.name}`;
                const definition = columns[index]!;
                const active = anchors.some(item => item.node === node);
                const routed = trace?.counts.get(node) ?? 0;
                const faded = Boolean(trace && !routed && !active);
                const count = trace ? routed : node.members.length;
                const countLabel = trace && routed !== node.members.length
                  ? `${number.format(routed)} de ${number.format(node.members.length)}` : number.format(count);
                const quantityLabel = `${countLabel} ${node.members.length === 1 ? 'negocio' : 'negocios'}`;
                const seriesOf = routeSeries?.[index] ?? historical.series[index]!;
                const series = seriesOf(node.members.map(definition.value));
                const trend = sankeyTrendSummary(series);
                const labelWidth = Math.min(Math.max(102, name.length * 7 + 13), columnWidths[index]! - 24);
                const toggle = () => togglePoint({ column: axisKey, key: node.key });
                const routeHeight = node.height * routed / node.members.length;
                return <g key={JSON.stringify([axisKey, node.key])} className="pipeline-profile-node" role="button" data-faded={faded}
                  tabIndex={0} aria-pressed={active} aria-label={`${title} · ${quantityLabel}`}
                  aria-description={trend}
                  onClick={toggle} onKeyDown={event => activate(event, toggle)}>
                  <title>{title} · {quantityLabel} · {trend}</title>
                  <rect className="pipeline-profile-node-bar" x={columnX[index]} y={node.y} width="9" height={node.height} rx="3"
                    fill={axis[axisKey].color} fillOpacity={routed && routed !== node.members.length ? .23 : undefined} />
                  {routed > 0 && routed < node.members.length && <rect x={columnX[index]} y={y - routeHeight / 2}
                    width="9" height={routeHeight} rx="3" fill={axis[axisKey].color} />}
                  <rect className="pipeline-profile-label" x={columnX[index]! + 13} y={y - 23} width={labelWidth} height="46" rx="7" />
                  <text x={columnX[index]! + 19} y={y - 9}>{name}</text>
                  <text className="pipeline-profile-node-count" x={columnX[index]! + 19} y={y + 3}>{countLabel}</text>
                  <SankeyTrendLine points={series} x={columnX[index]! + 19} y={y + 7} width={labelWidth - 12} />
                  <rect className="sankey-bar-hit" aria-hidden="true" x={columnX[index]! - 7} y={y - Math.max(node.height, 16) / 2}
                    width="22" height={Math.max(node.height, 16)} fill="transparent" pointerEvents="all" />
                </g>;
              }))}
            </svg>
          </div>
        </div>
      </section>
      <section className="pipeline-profile-panel" aria-labelledby="pipeline-profile-products">
        <div className="pipeline-profile-panel-heading">
          <h3 id="pipeline-profile-products">Productos y cantidades</h3>
          <p>Cantidades e importes medianos de los registros disponibles. El MRR mensual y el setup de pago único corresponden al negocio completo. Un negocio con varios productos aparece en cada fila correspondiente.</p>
        </div>
        <div className="pipeline-profile-scroll" role="region" aria-label="Desglose por producto" tabIndex={0}>
          <table className="pipeline-profile-table pipeline-profile-products-table">
            <thead><tr><th scope="col">Producto</th><th scope="col">Negocios</th><th scope="col">Oportunidades</th><th scope="col">Upsell</th><th scope="col">Otros tipos</th><th scope="col">Ganados</th><th scope="col">Cantidad mediana</th><th scope="col">MRR mediano</th><th scope="col">Setup mediano</th></tr></thead>
            <tbody>{[...products.map(row => ({ name: row.product.label, key: row.product.key, deals: row.deals })),
              ...(missing.length ? [{ name: missingProduct, key: '', deals: missing }] : [])].map(row => {
              const groups = [
                ['Todos los tipos', row.deals],
                ['Oportunidad', row.deals.filter(deal => profileBusinessType(deal) === 'opportunity')],
                ['Upsell', row.deals.filter(deal => profileBusinessType(deal) === 'upsell')],
                ['Otros tipos', row.deals.filter(deal => profileBusinessType(deal) === 'other')],
                ['Ganados', row.deals.filter(deal => profileStatus(deal.stage) === 'Ganado')],
              ] as const;
              const quantities = profileProductQuantities(row.key, row.deals);
              return <tr key={row.key}><th scope="row">{row.name}</th>{groups.map(([label, items]) => <td key={label}>
                {items.length ? <button type="button" aria-label={`${row.name} · ${label} · ${number.format(items.length)} negocios`}
                  onClick={event => open(`${row.name} · ${label}`, items, event.currentTarget)}>{number.format(items.length)}</button> : '0'}
              </td>)}
                <td className="pipeline-profile-estimates">{quantities.length ? quantities.map(({ field, typical, known }) => <div key={field}>
                  <strong>{quantityNumber.format(typical)} {profileQuantityFields[field].toLowerCase()}</strong>
                  <small>{number.format(known)} de {number.format(row.deals.length)} negocios</small>
                </div>) : 'Sin cantidad atribuible'}</td>
                {(['mrr', 'setup'] as const).map(metric => {
                  const amounts = profileMoneyStats(row.deals, metric);
                  return <td key={metric} className="pipeline-profile-estimates">{amounts.length ? amounts.map(({ currency, typical, known }) => <div key={currency}>
                    <strong>{money(typical, currency)}</strong><small>{number.format(known)} de {number.format(row.deals.length)} negocios</small>
                  </div>) : 'Sin dato'}</td>;
                })}
              </tr>;
            })}</tbody>
          </table>
        </div>
      </section>
    </> : <p className="empty-state">{basis === 'meetings'
      ? 'No hay reuniones vinculadas a negocios para este período y estos filtros.'
      : 'No hay entradas a E0 o E1 para este período y estos filtros.'}</p>}
    <Dialog open={drill !== null} onOpenChange={value => { if (!value) setDrill(null); }}>
      {drill && <DialogContent className="pipeline-profile-dialog" onCloseAutoFocus={event => {
        if (origin.current instanceof HTMLElement || origin.current instanceof SVGElement) {
          event.preventDefault();
          origin.current.focus();
        }
      }}>
        <DialogTitle>{drill.title}</DialogTitle>
        <DialogDescription>{number.format(drill.deals.length)} negocios del alcance seleccionado.</DialogDescription>
        <div className="pipeline-profile-scroll" tabIndex={0} role="region" aria-label="Negocios del detalle">
          <table className="pipeline-profile-table">
            <thead><tr><th scope="col">Negocio</th><th scope="col">Tipo</th><th scope="col">Casos de uso<DiioSource /></th><th scope="col">Industria y tamaño</th>{intermediates.includes('icpFit') && <th scope="col">ICP Fit Adobo</th>}
              {intermediates.includes('icpScore') && <th scope="col">ICP Score Adobo</th>}
              <th scope="col">Etapa actual</th><th scope="col">Productos y cantidades</th><th scope="col">MRR</th><th scope="col">Setup / OTF</th>
              {basis === 'meetings' && <th scope="col">Reuniones</th>}</tr></thead>
            <tbody>{[...drill.deals].sort((a, b) => a.name.localeCompare(b.name, 'es')).map(deal => <tr key={deal.id}>
              <th scope="row"><a href={deal.url} target="_blank" rel="noreferrer">{deal.name} <ExternalLink size={12} aria-hidden="true" /></a><small>{deal.owner}</small></th>
              <td>{deal.typeLabel}</td><td>{caseCombination(deal)} <DiioDetail id={deal.id} name={deal.name} /></td><td>{deal.industry}<small>{deal.size}</small></td>
              {intermediates.includes('icpFit') && <td>{profileIcpFit(deal)}</td>}
              {intermediates.includes('icpScore') && <td>{icpScoreValue(deal.icpScore) ?? 'Sin dato'}</td>}
              <td>{deal.stageLabel}<small>{profileStatus(deal.stage)}</small></td>
              <td>{productCombination(deal)}
                {profileQuantityKeys.map(field => {
                  const value = deal.pricing.quantities[field];
                  return value === undefined ? null : <small key={field}>{profileQuantityFields[field]} · {quantityNumber.format(value)}</small>;
                })}
              </td>
              <td>{money(deal.pricing.mrr, deal.pricing.currency)}</td><td>{money(deal.pricing.setup, deal.pricing.currency)}</td>
              {basis === 'meetings' && <td>{number.format(scope.meetingsByDeal.get(deal.id)?.length ?? 0)}</td>}
            </tr>)}</tbody>
          </table>
        </div>
      </DialogContent>}
    </Dialog>
  </>;
}
