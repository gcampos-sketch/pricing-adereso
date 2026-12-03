import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { layoutPipelineFlow } from '@/lib/pipeline-analysis';
import { getPipelineProfile } from '@/lib/pipeline-profile.functions';
import { getMeetingMetrics } from '@/lib/pulse.functions';
import {
  missingProduct, pipelineProductRanking, productCombination, profileBusinessType, profileColumns, profileStatus, scopePipelineProfile,
  type PipelineProfileDeal, type PipelineProfileReport, type ProfileCohort,
} from '@/lib/pipeline-profile';
import type { MeetingEvent, MeetingReport } from '@/lib/meeting-metrics';
import type { RoleFilter } from '@/lib/owner-roles';
import './PipelineProfile.css';

const number = new Intl.NumberFormat('es-CL');
const date = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeZone: 'America/Coyhaique' });
const segmentLabels: Record<string, string> = { inbound: 'Inbound', outbound: 'Outbound', upsell: 'Upsell', crossSell: 'Cross sell' };
const cohorts = [['meetings', 'Reuniones del período'], ['entered', 'Ingresos al pipeline']] as const;
const emptyMeetings: MeetingEvent[] = [];
const columnWidths = [166, 174, 172, 152, 226];
const chartWidth = columnWidths.reduce((total, width) => total + width, 0);
const columnX = columnWidths.map((_, index) => 14 + columnWidths.slice(0, index).reduce((total, width) => total + width, 0));
const accent = ['#9e94f8', '#8daeff', '#71c9cc', '#8bcaa9', '#e3b77f'];

type ProfileScope = { owner: string; role: RoleFilter; periods: string[]; rangeLabel: string; segment: string; readAt: string };
type Drill = { title: string; deals: PipelineProfileDeal[] };

export function PipelineProfile({ owner, role, periods, rangeLabel, segment, readAt }: ProfileScope) {
  const [basis, setBasis] = useState<ProfileCohort>('meetings');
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

  return <section className="pipeline-profile" aria-label="Perfil del pipeline comercial">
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
          periods={periods} segment={segment} basis={basis} />}
  </section>;
}

function ProfileAnalysis({ report, meetingReport, periods, segment, basis }: {
  report: PipelineProfileReport;
  meetingReport: MeetingReport | undefined;
  periods: string[];
  segment: string;
  basis: ProfileCohort;
}) {
  const [type, setType] = useState('');
  const [product, setProduct] = useState('');
  const [drill, setDrill] = useState<Drill | null>(null);
  const origin = useRef<Element | null>(null);
  const population = useMemo(() => report.deals.filter(deal =>
    !segmentLabels[segment] || deal.segment === segmentLabels[segment],
  ), [report, segment]);
  const scope = useMemo(() => scopePipelineProfile(population, meetingReport?.events ?? emptyMeetings, periods,
    Math.max(Date.parse(report.readAt), Date.parse(meetingReport?.fetchedAt ?? report.readAt)), basis,
  ), [population, meetingReport, periods, report.readAt, basis]);
  const typeOptions = [...new Map(scope.deals.map(deal => [deal.type, deal.typeLabel]))]
    .sort((a, b) => a[1].localeCompare(b[1], 'es'));
  const productOptions = useMemo(() => pipelineProductRanking(scope.deals), [scope.deals]);
  const deals = useMemo(() => scope.deals.filter(deal =>
    (!type || type === `type:${deal.type}`) &&
    (!product || (product === 'missing' ? !deal.products.length : deal.products.some(item => product === `product:${item.key}`))),
  ), [scope.deals, type, product]);
  const graph = useMemo(() => layoutPipelineFlow(deals, profileColumns), [deals]);
  const products = useMemo(() => pipelineProductRanking(deals), [deals]);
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
    <div className="pipeline-profile-filters">
      <label>Tipo de negocio <select value={type} onChange={event => setType(event.target.value)}>
        <option value="">Todos los tipos</option>
        {typeOptions.map(([key, label]) => <option key={key} value={`type:${key}`}>{label}</option>)}
      </select></label>
      <label>Producto <select value={product} onChange={event => setProduct(event.target.value)}>
        <option value="">Todos los productos</option>
        {productOptions.map(({ product: item }) => <option key={item.key} value={`product:${item.key}`}>{item.label}</option>)}
        {scope.deals.some(deal => !deal.products.length) && <option value="missing">{missingProduct}</option>}
      </select></label>
      {(type || product) && <button type="button" className="tab" onClick={() => { setType(''); setProduct(''); }}>Limpiar filtros</button>}
    </div>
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
    </div>
    <p className="pipeline-profile-note">
      {meetingReport && (meetingReport.source === 'diio-hubspot'
        ? `Edición Diio + HubSpot del ${date.format(Date.parse(meetingReport.fetchedAt))}. `
        : 'Cobertura parcial de reuniones según el historial disponible en HubSpot. ')}
      {meetingReport?.source === 'diio-hubspot' && (!meetingReport.complete || meetingReport.unresolved > 0) && 'La cobertura de reuniones es parcial. '}
      {basis === 'meetings' && 'Se incluyen reuniones con un negocio vinculado en este alcance. '}
      Industria, tamaño, etapa y productos reflejan los datos actuales del negocio.
    </p>
    {deals.length ? <>
      <section className="pipeline-profile-panel" aria-labelledby="pipeline-profile-chart">
        <div className="pipeline-profile-panel-heading">
          <h3 id="pipeline-profile-chart">Flujo de negocios</h3>
          <p>El ancho representa negocios únicos. Selecciona una barra o un flujo para abrir su detalle.</p>
        </div>
        <div className="pipeline-profile-scroll" tabIndex={0} role="region" aria-label="Sankey desplazable horizontalmente">
          <div className="pipeline-profile-chart" style={{ minWidth: chartWidth }}>
            <div className="pipeline-profile-columns" style={{ gridTemplateColumns: columnWidths.map(width => `${100 * width / chartWidth}%`).join(' ') }}>
              {graph.columns.map(column => <span key={column.title}>{column.title}</span>)}
            </div>
            <svg viewBox={`0 0 ${chartWidth} ${graph.height}`} width="100%" aria-label="Distribución del pipeline por tipo, industria, tamaño, estado y productos">
              {graph.links.map(({ depth, source, target, members, width, y1, y2 }) => {
                const start = columnX[depth]! + 9;
                const end = columnX[depth + 1]!;
                const center = (start + end) / 2;
                const title = `${source.name} → ${target.name}`;
                const path = `M${start},${y1} C${center},${y1} ${center},${y2} ${end},${y2} L${end},${y2 + width} C${center},${y2 + width} ${center},${y1 + width} ${start},${y1 + width} Z`;
                return <path key={JSON.stringify([depth, source.key, target.key])} className="pipeline-profile-link"
                  d={path} fill={accent[depth]} role="button" tabIndex={0} aria-haspopup="dialog"
                  aria-label={`${title} · ${number.format(members.length)} negocios`}
                  onClick={event => open(title, members, event.currentTarget)}
                  onKeyDown={event => activate(event, () => open(title, members, event.currentTarget))}>
                  <title>{title} · {number.format(members.length)} negocios</title>
                </path>;
              })}
              {graph.columns.flatMap((column, index) => column.nodes.map(node => {
                const y = node.y + node.height / 2;
                const max = index === 4 ? 28 : 21;
                const name = node.name.length > max ? `${node.name.slice(0, max - 1)}…` : node.name;
                const title = `${column.title} · ${node.name}`;
                return <g key={JSON.stringify([index, node.key])} className="pipeline-profile-node" role="button"
                  tabIndex={0} aria-haspopup="dialog" aria-label={`${title} · ${number.format(node.members.length)} negocios`}
                  onClick={event => open(title, node.members, event.currentTarget)}
                  onKeyDown={event => activate(event, () => open(title, node.members, event.currentTarget))}>
                  <title>{title} · {number.format(node.members.length)} negocios</title>
                  <rect x={columnX[index]} y={node.y} width="9" height={node.height} rx="3" fill={accent[index]} />
                  <rect className="pipeline-profile-label" x={columnX[index]! + 13} y={y - 16} width={Math.min(name.length * 7 + 13, columnWidths[index]! - 24)} height="32" rx="5" />
                  <text x={columnX[index]! + 19} y={y - 2}>{name}</text>
                  <text className="pipeline-profile-node-count" x={columnX[index]! + 19} y={y + 11}>{number.format(node.members.length)}</text>
                </g>;
              }))}
            </svg>
          </div>
        </div>
      </section>
      <section className="pipeline-profile-panel" aria-labelledby="pipeline-profile-products">
        <div className="pipeline-profile-panel-heading">
          <h3 id="pipeline-profile-products">Productos por tipo de negocio</h3>
          <p>Un negocio con varios productos aparece una vez en cada fila que le corresponde. El Sankey agrupa esos productos en una sola combinación.</p>
        </div>
        <div className="pipeline-profile-scroll" role="region" aria-label="Desglose por producto" tabIndex={0}>
          <table className="pipeline-profile-table">
            <thead><tr><th scope="col">Producto</th><th scope="col">Oportunidades</th><th scope="col">Upsell</th><th scope="col">Otros tipos</th><th scope="col">Total</th></tr></thead>
            <tbody>{[...products.map(row => ({ name: row.product.label, key: row.product.key, deals: row.deals })),
              ...(missing.length ? [{ name: missingProduct, key: '', deals: missing }] : [])].map(row => {
              const groups = [
                ['Oportunidad', row.deals.filter(deal => profileBusinessType(deal) === 'opportunity')],
                ['Upsell', row.deals.filter(deal => profileBusinessType(deal) === 'upsell')],
                ['Otros tipos', row.deals.filter(deal => profileBusinessType(deal) === 'other')],
                ['Todos los tipos', row.deals],
              ] as const;
              return <tr key={row.key}><th scope="row">{row.name}</th>{groups.map(([label, items]) => <td key={label}>
                {items.length ? <button type="button" aria-label={`${row.name} · ${label} · ${number.format(items.length)} negocios`}
                  onClick={event => open(`${row.name} · ${label}`, items, event.currentTarget)}>{number.format(items.length)}</button> : '0'}
              </td>)}</tr>;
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
            <thead><tr><th scope="col">Negocio</th><th scope="col">Tipo</th><th scope="col">Industria y tamaño</th><th scope="col">Etapa actual</th><th scope="col">Productos</th>
              {basis === 'meetings' && <th scope="col">Reuniones</th>}</tr></thead>
            <tbody>{[...drill.deals].sort((a, b) => a.name.localeCompare(b.name, 'es')).map(deal => <tr key={deal.id}>
              <th scope="row"><a href={deal.url} target="_blank" rel="noreferrer">{deal.name} <ExternalLink size={12} aria-hidden="true" /></a><small>{deal.owner}</small></th>
              <td>{deal.typeLabel}</td><td>{deal.industry}<small>{deal.size}</small></td>
              <td>{deal.stageLabel}<small>{profileStatus(deal.stage)}</small></td><td>{productCombination(deal)}</td>
              {basis === 'meetings' && <td>{number.format(scope.meetingsByDeal.get(deal.id)?.length ?? 0)}</td>}
            </tr>)}</tbody>
          </table>
        </div>
      </DialogContent>}
    </Dialog>
  </>;
}
