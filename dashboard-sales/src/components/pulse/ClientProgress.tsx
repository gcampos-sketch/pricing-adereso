import { Fragment, useMemo, useState, type ReactNode } from 'react';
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
  { id: 'table', label: 'Tabla' }, { id: 'stages', label: 'Por etapa' },
  { id: 'timeline', label: 'Cronología' }, { id: 'matrix', label: 'Matriz' },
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

function Project({ project, company, portalId, expanded }: {
  project: ClientProgressProject; company: ClientProgressCompany | undefined; portalId: string; expanded?: boolean;
}) {
  const stage = stageById.get(project.stage);
  return <details className="client-progress-item" open={expanded}>
    <summary>
      <span>{project.name}</span>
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
  </details>;
}

type ProjectRow = { project: ClientProgressProject; company: ClientProgressCompany | undefined };
type AccountGroup = { company: ClientProgressCompany; rows: ClientProgressProject[] };

function CompanyCard({ company, rows, portalId, expanded }: AccountGroup & { portalId: string; expanded?: boolean }) {
  return <details className="client-progress-item" open={expanded}>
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
  </details>;
}

function ProjectTable({ rows, portalId }: { rows: ProjectRow[]; portalId: string }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return <div className="client-progress-table-wrap">
    <table className="client-progress-table">
      <caption className="sr-only">Proyectos y alcance contratado</caption>
      <thead><tr>{['Proyecto', 'Empresa', 'Etapa', 'PM', 'CS', 'Salud', 'Productos', 'Canales', 'Plan Bot'].map(label =>
        <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{rows.map(({ project, company }) => {
        const stage = stageById.get(project.stage);
        const open = expanded === project.id;
        return <Fragment key={project.id}>
          <tr>
            <th scope="row"><button type="button" aria-expanded={open} onClick={() => setExpanded(open ? null : project.id)}>{project.name}</button></th>
            <td>{company?.name ?? (project.companyAssociation === 'ambiguous' ? 'Por confirmar' : 'Sin empresa')}</td>
            <td>{stage?.code} {stage?.label}</td>
            <td>{project.pm ?? 'Sin asignar'}</td>
            <td>{company ? company.csm ?? 'Sin asignar' : '—'}</td>
            <td>{company?.health ?? '—'}</td>
            <td>{project.products.join(', ') || '—'}</td>
            <td>{project.channels.join(', ') || '—'}</td>
            <td>{project.botPlan ?? '—'}</td>
          </tr>
          {open && <tr><td colSpan={9}><Project project={project} company={company} portalId={portalId} expanded /></td></tr>}
        </Fragment>;
      })}</tbody>
    </table>
  </div>;
}

function StageOverview({ rows, stage, onStage }: { rows: ClientProgressProject[]; stage: string; onStage: (next: string) => void }) {
  const counts = CLIENT_PROGRESS_STAGES.map(step => ({
    ...step, count: rows.filter(row => row.stage === step.id).length,
  }));
  const maximum = Math.max(1, ...counts.map(step => step.count));
  return <div className="client-progress-stage-overview" aria-label="Proyectos por etapa">
    {counts.map(step => <button key={step.id} type="button" aria-pressed={stage === step.id}
      onClick={() => onStage(stage === step.id ? '' : step.id)}>
      <span>{step.code} {step.label}</span>
      <span className="client-progress-stage-bar" aria-hidden="true"><span style={{ width: 100 * step.count / maximum + '%' }} /></span>
      <strong>{step.count}</strong>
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
  const [layout, setLayout] = useState<typeof layouts[number]['id']>('table');
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);
  const { companies, projects, stageRows, pmOptions, csOptions, productOptions } = useMemo(() => {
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
    const stageRows = scope.filter(project => {
      if (product && (product === UNASSIGNED ? project.products.length > 0 : !project.products.includes(product))) return false;
      if (pm && (pm === UNASSIGNED ? project.pm !== null : pm !== project.pm)) return false;
      const company = companyById.get(project.companyId ?? '');
      if (cs && (!company || (cs === UNASSIGNED ? company.csm !== null : cs !== company.csm))) return false;
      return !query || [project.name, project.owner, project.pm, company?.name, company?.csm]
        .some(value => value && findable(value).includes(query));
    });
    const rows = stageRows.filter(project => !stage || stage === project.stage);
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
      companies: groups, stageRows, pmOptions: [...pms].sort(collator.compare), csOptions: [...csms].sort(collator.compare),
      productOptions: [...productOptions].sort(collator.compare),
      projects: rows.map(project => ({ project, company: companyById.get(project.companyId ?? '') })),
    };
  }, [report, role, search, stage, pm, cs, product]);

  const selected = companies.find(group => group.company.id === selectedCompany);
  return <main className="pulse-main client-progress">
    {tabs}
    <header className="client-progress-header">
      <div>
        <h1 className="pulse-h1">{view === 'projects' ? 'Proyectos (deals)' : 'Clientes'}</h1>
        <p>{view === 'projects'
          ? 'Seguimiento por negocio, etapa y responsables.'
          : 'Salud de la empresa, incidencias reportadas en Diio y negocios asociados.'}</p>
      </div>
      <button type="button" className="tab" onClick={onRefresh} disabled={isRefreshing}>Actualizar</button>
    </header>
    {refreshFailed && <p role="status">Falló la última actualización. Se muestran los datos de la lectura anterior.</p>}
    <div className="client-progress-filters">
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
    {view === 'projects' ? <>
      <div className="client-progress-layout" role="group" aria-label="Vista de proyectos">
        {layouts.map(item => <button key={item.id} type="button" className="tab" aria-pressed={layout === item.id}
          onClick={() => setLayout(item.id)}>{item.label}</button>)}
      </div>
      <p aria-live="polite">{projects.length} {projects.length === 1 ? 'proyecto' : 'proyectos'}</p>
      {layout === 'stages' && <StageOverview rows={stageRows} stage={stage} onStage={setStage} />}
      {layout === 'matrix' && <>
        <ClientProgressMatrix companies={companies} onCompany={setSelectedCompany} />
        {selected && <CompanyCard key={selected.company.id} {...selected} portalId={portalId} expanded />}
      </>}
      {layout === 'timeline' && projects.map(({ project, company }) =>
        <Project key={project.id} project={project} company={company} portalId={portalId} />)}
      {(layout === 'table' || layout === 'stages') && projects.length > 0 && <ProjectTable rows={projects} portalId={portalId} />}
      {!projects.length && <p className="empty-state">No hay proyectos para estos filtros.</p>}
    </> : <>
      <p aria-live="polite">{companies.length} {companies.length === 1 ? 'empresa' : 'empresas'} con proyectos</p>
      {companies.map(group => <CompanyCard key={group.company.id} {...group} portalId={portalId} />)}
      {!companies.length && <p className="empty-state">No hay empresas con proyectos vinculados para estos filtros.</p>}
    </>}
  </main>;
}
