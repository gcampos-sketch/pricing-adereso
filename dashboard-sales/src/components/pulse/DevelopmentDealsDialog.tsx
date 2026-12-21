import { DealHealthCell } from './DealHealth';
import { DiioSource } from './DiioSource';
import { DiioDetail } from './DiioDetail';
import { CaseFilter, DiioCase } from './UseCases';
import { deliveryFields, matchesCase } from '@/lib/diio-use-cases';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight, CalendarDays, ChevronDown, CircleAlert, CircleCheck, CircleHelp, OctagonAlert, Search,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { PROJECT_PILOT_STAGE } from '@/lib/commercial-outcomes';
import { pipelineLocalDay } from '@/lib/pipeline-cohorts';
import {
  deliveryOverdue, developmentHealth, PROJECT_ADVANCE_LABEL, type DevelopmentDealActivity, type DevelopmentDealSignals, type ProjectHealth,
} from '@/lib/project-delivery';
import { getDevelopmentDealContact, getDevelopmentDealSignals } from '@/lib/project-delivery.functions';
import { DealCardOperations } from './DealCardOperations';
import type { DealDTO } from '@/lib/pulse-types';
import './DevelopmentDealsDialog.css';

type SignalsById = Record<string, DevelopmentDealSignals | null>;
type Filter = ProjectHealth | 'all';

const healthLabels = {
  blocked: { label: 'Bloqueado', filter: 'Bloqueados', icon: OctagonAlert },
  risk: { label: 'En riesgo', filter: 'En riesgo', icon: CircleAlert },
  clear: { label: 'Sin riesgo reportado', filter: 'Sin riesgo reportado', icon: CircleCheck },
  unreviewed: { label: 'Sin evaluación', filter: 'Sin evaluación', icon: CircleHelp },
} as const;
const priority: ProjectHealth[] = ['blocked', 'risk', 'clear', 'unreviewed'];
const dateLabel = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const findable = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function DevelopmentDealCard({ deal, signals, activity, loadingContact, health, today }: {
  deal: DealDTO; signals: DevelopmentDealSignals | null | undefined; activity: DevelopmentDealActivity | undefined;
  loadingContact: boolean; health: ProjectHealth; today: string;
}) {
  const status = healthLabels[health];
  const stage = (signals?.stage ?? deal.stageId) === PROJECT_PILOT_STAGE ? 'E6.3 · Piloto' : 'E6.2 · Desarrollo';
  const headline = signals?.blocker ?? signals?.viabilityReason;
  const warningReasons = signals?.warningReasons ?? [];
  const date = signals?.targetDelivery;
  const overdue = signals && deliveryOverdue(signals, today);
  const riskLabel = health === 'blocked' ? 'Bloqueo' : 'Riesgo o bloqueo';
  const reasonLabel = signals?.blocker ? riskLabel : 'Viabilidad';
  const milestone = signals?.advanceAndMilestone;
  const focus = headline ?? milestone;
  const focusLabel = headline ? reasonLabel : 'Próximo hito';
  const longFocus = Boolean(focus && focus.length > 120);
  const advance = signals?.advanceStatus ? PROJECT_ADVANCE_LABEL[signals.advanceStatus] : null;
  const showAdvance = advance !== null && advance !== status.label;
  const more = [
    { diio: true, label: focusLabel, value: longFocus ? focus : null },
    { diio: true, label: deliveryFields.sspp_avance_verificado_y_proximo_hito, value: headline ? milestone : null },
    { diio: true, label: deliveryFields.sspp_de_quien_depende_el_proximo_avance, value: signals?.nextParty },
    { diio: true, label: deliveryFields.sspp_estado_del_avance, value: advance && !showAdvance ? advance : null },
    { diio: true, label: deliveryFields.diio_status_puesta_en_marcha_proyecto, value: signals?.viability },
    { label: 'Status Proyecto · HubSpot', value: signals?.projectStatus },
    { diio: true, label: deliveryFields.sspp_fecha_de_salida_a_produccion_en_riesgo, value: signals?.launchRisk ? 'Salida en riesgo' : null },
    { diio: true, label: 'Motivo de viabilidad', value: signals?.blocker ? signals.viabilityReason : null },
    { label: 'Motivo de retraso', value: signals?.delayReason },
    { label: 'Motivos de Warning registrados', value: warningReasons.join(' · ') },
  ].filter(item => item.value);
  return <article className="development-card" data-health={health}>
    <div className="development-card-top">
      <span className="development-status"><status.icon size={15} aria-hidden="true" />{signals === null ? 'Sin datos actuales' : status.label}</span>
      <span className="development-stage">{stage}</span>
    </div>
    <div className="development-identity">
      <div className="development-card-title">
        <h3><a href={deal.url} target="_blank" rel="noreferrer">{deal.name} <ArrowUpRight size={15} aria-hidden="true" /><span className="sr-only"> · Abrir en HubSpot</span></a></h3>
        <DiioDetail id={deal.id} name={deal.name} />
      </div>
      {(deal.owner || showAdvance) && <p>{[deal.owner, showAdvance ? advance : null].filter(Boolean).join(' · ')}{showAdvance && <DiioSource field={deliveryFields.sspp_estado_del_avance} />}</p>}
      <DiioCase deal={deal} />
    </div>
    <div className="development-date" data-overdue={overdue || undefined}>
      <CalendarDays size={18} aria-hidden="true" />
      <dl>
        <dt title="Fecha estimada de entrega registrada en HubSpot">Salida a producción tentativa</dt>
        <dd>{date ? <time dateTime={date}>{dateLabel.format(new Date(date + 'T00:00:00Z'))}</time> : signals ? 'Sin fecha registrada' : 'Dato no disponible'}</dd>
      </dl>
      {overdue && <span>Vencida</span>}
    </div>
    {focus && <div className="development-signals">
      <div><h4>{focusLabel}<DiioSource /></h4><p className={longFocus ? 'development-reason-preview' : undefined}>{focus}</p></div>
    </div>}
    <DealHealthCell deal={deal} kind="implementation" card />
    <DealCardOperations billing={signals?.billing} contact={activity?.contact} portal={signals?.portal} portalNotes={activity?.portalNotes}
      dealUrl={deal.url} loadingContact={loadingContact} fallbackFinanceAlert={deal.financeAlert} />
    {more.length > 0 && <details className="development-more">
      <summary>Hitos y detalles <ChevronDown size={15} aria-hidden="true" /></summary>
      <dl>{more.map(item => <div key={item.label}><dt>{item.label}{item.diio && <DiioSource field={item.label} />}</dt><dd>{item.value}</dd></div>)}</dl>
    </details>}
  </article>;
}

export function DevelopmentDealCards({ deals, details, contacts, loadingContact, today }: {
  deals: DealDTO[]; details: SignalsById | undefined; contacts: Record<string, DevelopmentDealActivity> | undefined;
  loadingContact: boolean; today: string;
}) {
  const [caseFilter, setCaseFilter] = useState("");
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const cards = useMemo(() => deals.map(deal => {
    const signals = details?.[deal.id];
    return { deal, signals, health: developmentHealth(signals, today) };
  }).sort((a, b) => priority.indexOf(a.health) - priority.indexOf(b.health) ||
    (a.signals?.targetDelivery ?? '9999').localeCompare(b.signals?.targetDelivery ?? '9999') ||
    a.deal.name.localeCompare(b.deal.name, 'es')), [deals, details, today]);

  const query = findable(search.trim());
  const searched = cards.filter(({ deal }) => matchesCase(deal, caseFilter) && (!query || findable(deal.name + ' ' + deal.owner).includes(query)));
  const visible = searched.filter(({ health }) => filter === 'all' || health === filter);
  if (!deals.length) return <p className="development-message">No hay deals en desarrollo para los filtros actuales.</p>;
  return <>
    <div className="development-toolbar">
      <CaseFilter deals={deals} value={caseFilter} onChange={setCaseFilter} />
      <div className="development-filters" role="group" aria-label="Filtrar por estado">
        {(['all', ...priority] as const).map(key => {
          const count = key === 'all' ? searched.length : searched.filter(({ health }) => health === key).length;
          return <button type="button" data-health={key} key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {key !== 'all' && <span className="development-dot" aria-hidden="true" />}
            {key === 'all' ? 'Todos' : healthLabels[key].filter} <span className="development-count">{count}</span>
          </button>;
        })}
      </div>
      <label className="development-search">
        <Search size={16} aria-hidden="true" />
        <span className="sr-only">Buscar por deal o comercial</span>
        <input type="search" placeholder="Buscar deal o comercial" value={search} onChange={event => setSearch(event.target.value)} />
      </label>
    </div>
    {visible.length ? <div className="development-grid">
      {visible.map(card => <DevelopmentDealCard {...card} activity={contacts?.[card.deal.id]} loadingContact={loadingContact} today={today} key={card.deal.id} />)}
    </div> : <p className="development-message">No hay deals que coincidan con esta búsqueda y estado.</p>}
  </>;
}

export function DevelopmentDealsDialog({ deals, now, onClose, returnFocus }: {
  deals: DealDTO[]; now: number; onClose: () => void; returnFocus: () => void;
}) {
  const ids = useMemo(() => [...new Set(deals.map(deal => deal.id))].sort(), [deals]);
  const result = useQuery({
    queryKey: ['development-deal-signals', ids],
    queryFn: async () => {
      const batches = Array.from({ length: Math.ceil(ids.length / 100) }, (_, batch) => ids.slice(batch * 100, batch * 100 + 100));
      const received = await Promise.all(batches.map(group => getDevelopmentDealSignals({ data: { ids: group } })));
      return Object.assign({}, ...received) as SignalsById;
    },
    enabled: ids.length > 0,
    retry: false,
    staleTime: 60_000,
  });
  const contact = useQuery({
    queryKey: ['development-deal-contact', ids],
    queryFn: async () => {
      const batches = Array.from({ length: Math.ceil(ids.length / 50) }, (_, batch) => ids.slice(batch * 50, batch * 50 + 50));
      const responses = await Promise.allSettled(batches.map(group => getDevelopmentDealContact({ data: { ids: group } })));
      const successful = responses.filter(response => response.status === 'fulfilled');
      const rows: Record<string, DevelopmentDealActivity> = Object.assign({}, ...successful.map(response => response.value));
      return { rows, partial: successful.length !== responses.length };
    },
    enabled: ids.length > 0,
    retry: false,
    staleTime: 60_000,
  });
  const today = pipelineLocalDay(new Date(now).toISOString());
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="development-dialog" overlayClassName="deal-cards-backdrop" positionByInsets onCloseAutoFocus={event => {
      event.preventDefault();
      returnFocus();
    }}>
      <header className="development-heading">
        <DialogTitle>Deals en desarrollo</DialogTitle>
        <DialogDescription>{deals.length} {deals.length === 1 ? 'deal' : 'deals'} · E6.2 Desarrollo y E6.3 Piloto</DialogDescription>
      </header>
      <div className="development-body">
        {result.isLoading && <p className="development-message" role="status">Cargando fechas y estados de HubSpot…</p>}
        {result.isError && <div className="development-message" role="status">
          No se pudieron consultar todos los detalles de HubSpot. <button type="button" onClick={() => void result.refetch()}>Reintentar</button>
        </div>}
        {contact.data?.partial && <p className="development-message" role="status">
          Faltan algunas lecturas de actividad. <button type="button" onClick={() => void contact.refetch()}>Reintentar actividad</button>
        </p>}
        {!result.isLoading && <DevelopmentDealCards deals={deals} details={result.data}
          contacts={contact.data?.rows} loadingContact={contact.isLoading || contact.isFetching} today={today} />}
      </div>
    </DialogContent>
  </Dialog>;
}
