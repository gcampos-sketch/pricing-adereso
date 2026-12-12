import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, ChevronDown, Pin, PinOff } from 'lucide-react';
import { getClientProgressMeetings } from '@/lib/client-progress.functions';
import { useClientProgressPins } from './useClientProgressPins';
import {
  CLIENT_PROGRESS_STAGES, type ClientProgressCompany, type ClientProgressProject, type ClientProgressReport,
} from '@/lib/client-progress';
import { roleOwnerIds, type RoleFilter } from '@/lib/owner-roles';
import { ClientSupportActivity } from './ClientSupportActivity';
import { ClientProgressMatrix } from './ClientProgressMatrix';
import './ClientProgress.css';

const stageById = new Map(CLIENT_PROGRESS_STAGES.map(stage => [stage.id, stage]));
const dateFormatter = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
const layouts = [
  { id: 'stages', label: 'Por etapa' },
  { id: 'timeline', label: 'Cronología de etapas' }, { id: 'meetings', label: 'Última reunión' },
  { id: 'matrix', label: 'Matriz' }, { id: 'table', label: 'Ver todo' },
] as const;
const UNASSIGNED = '__unassigned__';
const usd = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

const findable = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function dateLabel(day: string) {
  return dateFormatter.format(new Date(day + 'T00:00:00Z'));
}

function Signal({ label, value, missing = 'Sin dato en HubSpot' }: {
  label: string; value: ReactNode; missing?: string;
}) {
  return <div><dt>{label}</dt><dd>{value ?? missing}</dd></div>;
}

function HubSpotLink({ portalId, object, id }: { portalId: string; object: '0-2' | '0-3'; id: string }) {
  const url = `https://app.hubspot.com/contacts/${portalId}/record/${object}/${encodeURIComponent(id)}`;
  return <a href={url} target="_blank" rel="noreferrer">
    {object === '0-2' ? 'Abrir empresa en HubSpot' : 'Abrir negocio en HubSpot'}
  </a>;
}

type PinControl = { pinned: boolean; toggle: () => void };

function PinButton({ pin, name }: { pin: PinControl; name: string }) {
  return <button type="button" className="client-progress-pin" aria-pressed={pin.pinned}
    aria-label={(pin.pinned ? 'Desfijar ' : 'Fijar ') + name}
    title={pin.pinned ? 'Desfijar' : 'Fijar arriba'} onClick={pin.toggle}>
    {pin.pinned ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />}
  </button>;
}

function Project({ project, company, portalId, expanded, pin }: {
  project: ClientProgressProject; company: ClientProgressCompany | undefined; portalId: string; expanded?: boolean; pin?: PinControl;
}) {
  const stage = stageById.get(project.stage);
  return <div className="client-progress-card" data-pin={Boolean(pin)}>
    {pin && <PinButton pin={pin} name={project.name} />}
    <details className="client-progress-item" open={expanded}>
    <summary>
      <span>{project.name} {project.viability && <small data-signal={tone(project.viability)}>{project.viability}</small>}
        {company?.criticalIncident === 'Sí' && <small data-signal="critical">Incidencia crítica</small>}</span>
      <small>{company?.name ?? (project.companyAssociation === 'ambiguous' ? 'Empresa por confirmar' : 'Sin empresa vinculada')}</small>
      <span className="client-progress-stage">{stage?.code} {stage?.label}</span>
    </summary>
    <div className="client-progress-body">
      <dl className="client-progress-signals">
        <Signal label="PM del negocio" value={project.pm} missing="Sin PM asignado" />
        <Signal label="CS de la empresa" value={company?.csm} missing={company ? 'Sin CS asignado' : 'Empresa sin confirmar'} />
        <Signal label="Salud de la empresa · HubSpot" value={company?.health} />
        <Signal label="Comercial" value={project.owner} />
        <Signal label="Kickoff" value={project.kickoff && dateLabel(project.kickoff)} />
        <Signal label="Entrega estimada" value={project.targetDelivery && dateLabel(project.targetDelivery)} />
        <Signal label="Plan Bot" value={project.botPlan} />
        <Signal label="Productos a contratar" value={project.products.join(', ') || null} />
        <Signal label="Canales a conectar" value={project.channels.join(', ') || null} />
      </dl>
      <ol className="client-progress-timeline" aria-label="Etapas del pipeline y últimas fechas de ingreso registradas">
        {CLIENT_PROGRESS_STAGES.map(step => {
          const day = project.entries[step.id];
          const current = step.id === project.stage;
          return <li key={step.id} data-recorded={Boolean(day)} aria-current={current ? 'step' : undefined}>
            <strong>{step.code} {step.label}</strong>
            {current && <span>Etapa actual</span>}
            {day ? <time dateTime={day}>{dateLabel(day)}</time>
              : <small>Sin fecha registrada</small>}
          </li>;
        })}
      </ol>
      <dl className="client-progress-signals">
        <Signal label="Viabilidad de salida a producción" value={project.viability} />
        <Signal label="Motivo de viabilidad" value={project.viabilityReason} />
        <Signal label="Resultado de onboarding" value={project.onboarding} />
        <Signal label="Resumen de onboarding" value={project.onboardingSummary} />
      </dl>
      <ClientSupportActivity kind="deal" id={project.id} />
      <footer>
        <HubSpotLink portalId={portalId} object="0-3" id={project.id} />
      </footer>
    </div>
  </details></div>;
}

type ProjectRow = { project: ClientProgressProject; company: ClientProgressCompany | undefined };
type AccountGroup = { company: ClientProgressCompany; rows: ClientProgressProject[] };

function CompanyCard({ company, rows, portalId, expanded, pin }: AccountGroup & {
  portalId: string; expanded?: boolean; pin?: PinControl;
}) {
  return <div className="client-progress-card" data-pin={Boolean(pin)}>
    {pin && <PinButton pin={pin} name={company.name} />}
    <details className="client-progress-item" open={expanded}>
    <summary>
      <span>{company.name}</span>
      <small>{rows.length} {rows.length === 1 ? 'proyecto' : 'proyectos'}</small>
      <span className="client-progress-stage">Incidencia crítica en Diio · {company.criticalIncident ?? 'Sin dato'}</span>
    </summary>
    <div className="client-progress-body">
      <dl className="client-progress-signals">
        <Signal label="CS de la empresa" value={company.csm} missing="Sin CS asignado" />
        <Signal label="Salud de la empresa · HubSpot" value={company.health} />
        <Signal label="Empleados" value={company.employees} />
        <Signal label="MRR neto mensual" value={company.mrrUsd === null ? null : usd.format(company.mrrUsd)} />
        <Signal label="¿Se reportó una incidencia crítica?" value={company.criticalIncident} />
        <Signal label="Último motivo de incidencia crítica" value={company.lastCriticalIncidentReason} />
      </dl>
      <ClientSupportActivity kind="company" id={company.id} />
      <footer><HubSpotLink portalId={portalId} object="0-2" id={company.id} /></footer>
      {rows.map(project => <Project key={project.id} project={project} company={company} portalId={portalId} />)}
    </div>
  </details></div>;
}

function ProjectTable({ rows, portalId, pinFor }: {
  rows: ProjectRow[]; portalId: string; pinFor: (id: string) => PinControl;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return <div className="client-progress-table-wrap">
    <table className="client-progress-table">
      <caption className="sr-only">Proyectos y responsables</caption>
      <thead><tr>{['Proyecto', 'Etapa', 'Responsables', 'Estado'].map(label =>
        <th key={label} scope="col">{label}</th>)}<th scope="col"><span className="sr-only">Fijar</span></th></tr></thead>
      <tbody>{rows.map(({ project, company }) => {
        const stage = stageById.get(project.stage);
        const open = expanded === project.id;
        return <Fragment key={project.id}>
          <tr data-project-row>
            <th scope="row">
              <button type="button" aria-expanded={open} onClick={() => setExpanded(open ? null : project.id)}>
                <ChevronDown aria-hidden="true" />{project.name}
              </button>
              <small>{company?.name ?? (project.companyAssociation === 'ambiguous' ? 'Empresa por confirmar' : 'Sin empresa vinculada')}</small>
            </th>
            <td><span className="client-progress-stage">{stage?.code} {stage?.label}</span></td>
            <td className="client-progress-team">
              <span><small>PM</small><Avatar name={project.pm} /> {project.pm ?? 'Sin asignar'}</span>
              <span><small>CS</small><Avatar name={company?.csm ?? null} /> {company ? company.csm ?? 'Sin asignar' : '—'}</span>
            </td>
            <td className="client-progress-team">
              <span><small>Salida</small> <b data-signal={tone(project.viability)}>{project.viability ?? '—'}</b></span>
              {company?.criticalIncident === 'Sí' && <b data-signal="critical">Incidencia crítica</b>}
              <span><small>Salud</small> {company?.health ?? '—'}</span>
            </td>
            <td><PinButton pin={pinFor(project.id)} name={project.name} /></td>
          </tr>
          {open && <tr><td colSpan={5}><Project project={project} company={company} portalId={portalId} expanded /></td></tr>}
        </Fragment>;
      })}</tbody>
    </table>
  </div>;
}

const meetingDate = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Coyhaique',
});

function useMeetings() {
  return useQuery({
    queryKey: ['client-progress-meetings'],
    queryFn: () => getClientProgressMeetings(),
    staleTime: 60_000,
    refetchInterval: 90_000,
  });
}
const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Coyhaique' });
function age(at: number) {
  return (Date.parse(localDay.format(Date.now())) - Date.parse(localDay.format(at))) / 86400000;
}
function relative(at: number) {
  const days = age(at);
  return days === 0 ? 'Hoy' : days === 1 ? 'Ayer' : 'Hace ' + days + ' días';
}
function tone(value: string | null) {
  if (value === 'Bloqueada') return 'critical';
  if (value === 'En riesgo' || value === 'Replanificación requerida') return 'warning';
  return value === 'Viable On track' ? 'ok' : 'neutral';
}
function Avatar({ name }: { name?: string | null }) {
  if (!name || name.includes('sin resolver')) return null;
  return <i className="cp-avatar" aria-hidden="true">{name.trim().split(/\s+/).slice(0,2).map(word => word[0]).join('').toUpperCase()}</i>;
}

function MeetingChronology({ rows, portalId, pinFor }: {
  rows: ProjectRow[]; portalId: string; pinFor: (id: string) => PinControl;
}) {
  const [oldest, setOldest] = useState(false);
  const query = useMeetings();
  if (query.isPending) return <p className="client-progress-feedback" role="status">Consultando reuniones en HubSpot…</p>;
  const meetings = query.data;
  if (!meetings) return <p className="client-progress-feedback" role="status">
    No se pudieron cargar las reuniones. <button type="button" onClick={() => void query.refetch()}>Reintentar</button>
  </p>;
  const dated = rows.flatMap(row => {
    const meeting = meetings[row.project.id];
    return meeting?.state === 'dated' ? [{ ...row, at: meeting.at, day: meetingDate.format(meeting.at) }] : [];
  }).sort((a, b) => (oldest ? a.at - b.at : b.at - a.at) || collator.compare(a.project.name, b.project.name));
  const dates = new Map<string, typeof dated>();
  for (const row of dated) {
    const group = dates.get(row.day);
    if (group) group.push(row);
    else dates.set(row.day, [row]);
  }
  const missing = rows.filter(row => meetings[row.project.id]?.state === 'missing');
  const unavailable = rows.filter(row => !meetings[row.project.id] || meetings[row.project.id]?.state === 'unverified');
  const card = ({ project, company }: ProjectRow) => <Project key={project.id} project={project}
    company={company} portalId={portalId} pin={pinFor(project.id)} />;
  return <section aria-label="Cronología por última reunión">
    <div className="client-progress-meeting-toolbar">
      <p>Última reunión realizada en HubSpot, por deal.</p>
      <label>Orden <select value={oldest ? 'oldest' : 'recent'} onChange={event => setOldest(event.target.value === 'oldest')}>
        <option value="recent">Más recientes primero</option>
        <option value="oldest">Más antiguas primero</option>
      </select></label>
    </div>
    {query.isError && <p className="client-progress-feedback" role="status">Se muestran datos de la última lectura disponible.</p>}
    {[...dates].map(([day, deals]) => <section key={day} className="client-progress-date-group">
      <h2><strong>{relative(deals[0]!.at)}</strong> · {day} · {deals.length}</h2>{deals.map(card)}
    </section>)}
    {missing.length > 0 && <details className="client-progress-meeting-empty">
      <summary>Sin reunión realizada registrada <span>{missing.length}</span></summary>{missing.map(card)}
    </details>}
    {unavailable.length > 0 && <details className="client-progress-meeting-empty">
      <summary>Última reunión sin confirmar <span>{unavailable.length}</span></summary>{unavailable.map(card)}
    </details>}
  </section>;
}

function StageOverview({ rows, stage, onStage }: { rows: ClientProgressProject[]; stage: string; onStage: (next: string) => void }) {
  const counts = CLIENT_PROGRESS_STAGES.map(step => ({
    ...step, count: rows.filter(row => row.stage === step.id).length,
  }));
  const maximum = Math.max(1, ...counts.filter(step => step.code !== '8').map(step => step.count));
  return <div className="client-progress-stage-overview" role="group" aria-label="Proyectos por etapa">
    {counts.map(step => <button key={step.id} type="button" data-service={step.code === '8'} aria-pressed={stage === step.id}
      onClick={() => onStage(stage === step.id ? '' : step.id)}>
      <small>{step.code}{step.code === '8' && <CheckCircle2 size={15} aria-hidden="true" />}</small>
      <span className="client-progress-stage-name">{step.label}</span>
      <strong>{step.count}</strong>
      {step.code !== '8' && <span className="client-progress-stage-bar" aria-hidden="true">
        <span style={{ width: 100 * step.count / maximum + '%' }} />
      </span>}
    </button>)}
  </div>;
}

export function ClientProgress({ view, report, portalId, tabs, role, onRefresh, isRefreshing, refreshFailed }: {
  view: 'projects' | 'companies'; report: ClientProgressReport; portalId: string; tabs: ReactNode;
  role: RoleFilter; onRefresh: () => void; isRefreshing: boolean; refreshFailed: boolean;
}) {
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [pm, setPm] = useState('');
  const [cs, setCs] = useState('');
  const [product, setProduct] = useState('');
  const [layout, setLayout] = useState<typeof layouts[number]['id']>(layouts[0].id);
  const pins = useClientProgressPins();
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);
  const [metric, setMetric] = useState(0);
  const meetingsQuery = useMeetings();
  const meetings = meetingsQuery.data;
  const active = view === 'projects' ? metric : 0;
  const today = localDay.format(Date.now());
  const { counts, companies, projects, stageRows, pmOptions, csOptions, productOptions } = useMemo(() => {
    const allowed = roleOwnerIds(role);
    const companyById = new Map(report.companies.map(company => [company.id, company]));
    const query = findable(search.trim());
    const scope = report.projects.filter(project => !allowed || allowed.has(project.ownerId));
    const pms = new Set<string>();
    const csms = new Set<string>();
    const productOptions = new Set<string>();
    for (const project of scope) {
      if (project.pm && project.pm !== 'Asignado · nombre sin resolver') pms.add(project.pm);
      const csm = companyById.get(project.companyId ?? '')?.csm;
      if (csm) csms.add(csm);
      for (const option of project.products) productOptions.add(option);
    }
    const candidates = scope.filter(project => {
      if (product && (product === UNASSIGNED ? project.products.length > 0 : !project.products.includes(product))) return false;
      if (pm && (pm === UNASSIGNED ? project.pm !== null : pm !== project.pm)) return false;
      const company = companyById.get(project.companyId ?? '');
      if (cs && (!company || (cs === UNASSIGNED ? company.csm !== null : cs !== company.csm))) return false;
      return !query || [project.name, project.owner, project.pm, company?.name, company?.csm]
        .some(value => value && findable(value).includes(query));
    });
    const matches = (project: ClientProgressProject, key: number) => {
      if (key === 1) return ['warning','critical'].includes(tone(project.viability));
      if (key === 2) {
        const last = meetings?.[project.id];
        return last?.state === 'dated' && age(last.at) > 14;
      }
      if (key === 3) return companyById.get(project.companyId ?? '')?.criticalIncident === 'Sí';
      return true;
    };
    const inStage = (project: ClientProgressProject) => !stage || stage === project.stage;
    const counts = [0,1,2,3].map(key => candidates.filter(p => inStage(p) && matches(p,key)).length);
    const stageRows = candidates.filter(p => matches(p,active));
    const rows = stageRows.filter(inStage);
    rows.sort((a, b) => CLIENT_PROGRESS_STAGES.findIndex(step => step.id === a.stage) -
      CLIENT_PROGRESS_STAGES.findIndex(step => step.id === b.stage) || collator.compare(a.name, b.name));
    const byCompany = new Map<string, ClientProgressProject[]>();
    for (const row of rows) {
      if (!row.companyId) continue;
      const siblings = byCompany.get(row.companyId);
      if (siblings) siblings.push(row);
      else byCompany.set(row.companyId, [row]);
    }
    const groups = report.companies.filter(company => byCompany.has(company.id))
      .sort((a, b) => collator.compare(a.name, b.name))
      .map(company => ({ company, rows: byCompany.get(company.id) ?? [] }));
    return {
      counts, companies: groups, stageRows, pmOptions: [...pms].sort(collator.compare), csOptions: [...csms].sort(collator.compare),
      productOptions: [...productOptions].sort(collator.compare),
      projects: rows.map(project => ({ project, company: companyById.get(project.companyId ?? '') })),
    };
  }, [report, role, search, stage, pm, cs, product, active, meetings, today]);

  const selected = companies.find(group => group.company.id === selectedCompany);
  const projectPin = (id: string): PinControl => ({
    pinned: pins.pinned(`project:${id}`), toggle: () => pins.toggle(`project:${id}`),
  });
  const companyPin = (id: string): PinControl => ({
    pinned: pins.pinned(`company:${id}`), toggle: () => pins.toggle(`company:${id}`),
  });
  const pinnedProjects = projects.filter(({ project }) => projectPin(project.id).pinned);
  const standardProjects = pinnedProjects.length ? projects.filter(({ project }) => !projectPin(project.id).pinned) : projects;
  const pinnedCompanies = companies.filter(({ company }) => companyPin(company.id).pinned);
  return <main className="pulse-main client-progress">
    {tabs}
    <header className="client-progress-header">
      <div>
        <h1 className="pulse-h1">{view === 'projects' ? 'Proyectos (deals)' : 'Clientes'}</h1>
        <p>{view === 'projects'
          ? 'Seguimiento por negocio, etapa y responsables.'
          : 'Salud de la empresa, incidencias reportadas en Diio y negocios asociados.'}</p>
      </div>
      <button type="button" className="tab" onClick={() => { onRefresh(); void meetingsQuery.refetch(); }} disabled={isRefreshing}>Actualizar</button>
    </header>
    {refreshFailed && <p role="status">Falló la última actualización. Se muestran los datos de la lectura anterior.</p>}
    <div className="client-progress-filters" aria-label="Filtros">
      <label>Buscar<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Negocio, empresa o comercial" /></label>
      <label>Etapa actual<select value={stage} onChange={event => setStage(event.target.value)}>
        <option value="">Todas las etapas</option>
        {CLIENT_PROGRESS_STAGES.map(step => <option key={step.id} value={step.id}>{step.code} {step.label}</option>)}
      </select></label>
      <label>PM del negocio<select value={pm} onChange={event => setPm(event.target.value)}>
        <option value="">Todos los PM</option><option value={UNASSIGNED}>Sin PM asignado</option>
        {pmOptions.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>CS de la empresa<select value={cs} onChange={event => setCs(event.target.value)}>
        <option value="">Todos los CS</option><option value={UNASSIGNED}>Sin CS asignado</option>
        {csOptions.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label className="client-progress-product-filter">Productos a contratar
        <select value={product} onChange={event => setProduct(event.target.value)}>
          <option value="">Todos los productos</option>
          <option value={UNASSIGNED}>Sin productos registrados</option>
          {productOptions.map(name => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
    </div>
    {(search || stage || pm || cs || product || active !== 0) && <div className="cp-clear">
      <button type="button" onClick={() => { setSearch(''); setStage(''); setPm(''); setCs(''); setProduct(''); setMetric(0); }}>
        Limpiar filtros ({[search,stage,pm,cs,product,active].filter(Boolean).length}) ×
      </button></div>}
    {view === 'projects' ? <>
      <div className="cp-metrics" role="group" aria-label="Filtrar proyectos">
        {['Todos los proyectos','Salida en riesgo','Última reunión hace más de 14 días','Empresa con incidencia crítica'].map((label,i) =>
          <button key={label} type="button" aria-pressed={active === i} disabled={i === 2 && !meetings}
            onClick={() => setMetric(active === i ? 0 : i)}>
            <strong>{i === 2 && !meetings ? (meetingsQuery.isPending ? '…' : '—') : counts[i]}</strong>{label}
          </button>)}
      </div>
      {active === 1 && <p className="client-progress-feedback">Incluye salidas en riesgo, bloqueadas o con replanificación requerida.</p>}
      {active === 2 && <p className="client-progress-feedback">Solo reuniones realizadas con fecha confirmada en HubSpot.</p>}
      {meetingsQuery.isError && layout !== 'meetings' && <p role="status">Falló la actualización de reuniones. Usa Actualizar para reintentar.</p>}
      <div className="client-progress-layout" role="group" aria-label="Vista de proyectos">
        {layouts.map(item => <button key={item.id} type="button" className="tab" aria-pressed={layout === item.id}
          onClick={() => setLayout(item.id)}>{item.label}</button>)}
      </div>
      <p aria-live="polite">{projects.length} {projects.length === 1 ? 'proyecto' : 'proyectos'}</p>
      {pinnedProjects.length > 0 && <section className="client-progress-pinned" aria-label="Proyectos fijados">
        <h2><Pin aria-hidden="true" />Fijados <small>{pinnedProjects.length}</small></h2>
        {pinnedProjects.map(({ project, company }) => <Project key={project.id} project={project}
          company={company} portalId={portalId} pin={projectPin(project.id)} />)}
      </section>}
      {layout === 'meetings' && projects.length > 0 &&
        <MeetingChronology rows={projects} portalId={portalId} pinFor={projectPin} />}
      {layout === 'stages' && <StageOverview rows={stageRows} stage={stage} onStage={setStage} />}
      {layout === 'matrix' && <>
        <ClientProgressMatrix companies={companies} onCompany={setSelectedCompany} />
        {selected && <CompanyCard key={selected.company.id} {...selected} portalId={portalId} pin={companyPin(selected.company.id)} expanded />}
      </>}
      {layout === 'timeline' && standardProjects.map(({ project, company }) =>
        <Project key={project.id} project={project} company={company} portalId={portalId} pin={projectPin(project.id)} />)}
      {(layout === 'table' || layout === 'stages') && standardProjects.length > 0 && <ProjectTable rows={standardProjects} portalId={portalId} pinFor={projectPin} />}
      {!projects.length && <p className="empty-state">No hay proyectos para estos filtros.</p>}
    </> : <>
      <p aria-live="polite">{companies.length} {companies.length === 1 ? 'empresa' : 'empresas'} con proyectos</p>
      {pinnedCompanies.length > 0 && <section className="client-progress-pinned" aria-label="Empresas fijadas">
        <h2><Pin aria-hidden="true" />Fijadas <small>{pinnedCompanies.length}</small></h2>
        {pinnedCompanies.map(group => <CompanyCard key={group.company.id} {...group} portalId={portalId} pin={companyPin(group.company.id)} />)}
      </section>}
      {companies.filter(({ company }) => !companyPin(company.id).pinned)
        .map(group => <CompanyCard key={group.company.id} {...group} portalId={portalId} pin={companyPin(group.company.id)} />)}
      {!companies.length && <p className="empty-state">No hay empresas con proyectos vinculados para estos filtros.</p>}
    </>}
  </main>;
}
