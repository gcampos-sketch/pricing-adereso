import { useMemo, useState, type ReactNode } from 'react';
import {
  CLIENT_PROGRESS_STAGES, type ClientProgressCompany, type ClientProgressProject, type ClientProgressReport,
} from '@/lib/client-progress';
import { roleOwnerIds, type RoleFilter } from '@/lib/owner-roles';
import './ClientProgress.css';

const stageById = new Map(CLIENT_PROGRESS_STAGES.map(stage => [stage.id, stage]));
const dateFormatter = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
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

function Project({ project, company, portalId }: {
  project: ClientProgressProject; company: ClientProgressCompany | undefined; portalId: string;
}) {
  const stage = stageById.get(project.stage);
  return <details className="client-progress-item">
    <summary>
      <span>{project.name}</span>
      <small>{company?.name ?? (project.companyAssociation === 'ambiguous' ? 'Empresa por confirmar' : 'Sin empresa vinculada')}</small>
      <span className="client-progress-stage">{stage?.code} {stage?.label}</span>
    </summary>
    <div className="client-progress-body">
      <dl className="client-progress-signals">
        <Signal label="PM del negocio" value={project.pm} missing="Sin PM asignado" />
        <Signal label="CS de la empresa" value={company?.csm} missing={company ? 'Sin CS asignado' : 'Empresa sin confirmar'} />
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
      <footer>
        <HubSpotLink portalId={portalId} object="0-3" id={project.id} />
      </footer>
    </div>
  </details>;
}

export function ClientProgress({ view, report, portalId, tabs, role, onRefresh, isRefreshing, refreshFailed }: {
  view: 'projects' | 'companies'; report: ClientProgressReport; portalId: string; tabs: ReactNode;
  role: RoleFilter; onRefresh: () => void; isRefreshing: boolean; refreshFailed: boolean;
}) {
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const { companies, projects } = useMemo(() => {
    const allowed = roleOwnerIds(role);
    const companyById = new Map(report.companies.map(company => [company.id, company]));
    const query = findable(search.trim());
    const rows = report.projects.filter(project => {
      if (allowed && !allowed.has(project.ownerId)) return false;
      if (stage && stage !== project.stage) return false;
      const company = companyById.get(project.companyId ?? '');
      return [project.name, project.owner, project.pm, company?.name, company?.csm]
        .some(value => value && findable(value).includes(query));
    });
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
      companies: groups,
      projects: rows.map(project => ({ project, company: companyById.get(project.companyId ?? '') })),
    };
  }, [report, role, search, stage]);

  return <main className="pulse-main client-progress">
    {tabs}
    <header className="client-progress-header">
      <div>
        <h1 className="pulse-h1">{view === 'projects' ? 'Proyectos (deals)' : 'Clientes'}</h1>
        <p>{view === 'projects'
          ? 'Seguimiento por negocio. La línea de tiempo muestra la última fecha de ingreso registrada por etapa.'
          : 'Última evaluación de incidencias registrada por Diio en HubSpot y seguimiento de los negocios de cada empresa.'}</p>
      </div>
      <button type="button" className="tab" onClick={onRefresh} disabled={isRefreshing}>Actualizar</button>
    </header>
    {refreshFailed && <p role="status">Falló la última actualización. Se muestran los datos de la lectura anterior.</p>}
    <div className="client-progress-filters">
      <label>Buscar<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Negocio, empresa, comercial, PM o CS" /></label>
      <label>Etapa actual<select value={stage} onChange={event => setStage(event.target.value)}>
        <option value="">Todas las etapas</option>
        {CLIENT_PROGRESS_STAGES.map(step => <option key={step.id} value={step.id}>{step.code} {step.label}</option>)}
      </select></label>
    </div>
    {view === 'projects' ? <>
      <p aria-live="polite">{projects.length} {projects.length === 1 ? 'proyecto' : 'proyectos'}</p>
      {projects.map(({ project, company }) => <Project key={project.id} project={project} company={company} portalId={portalId} />)}
      {!projects.length && <p className="empty-state">No hay proyectos para estos filtros.</p>}
    </> : <>
      <p aria-live="polite">{companies.length} {companies.length === 1 ? 'empresa' : 'empresas'} con proyectos</p>
      {companies.map(({ company, rows }) => <details key={company.id} className="client-progress-item">
        <summary><span>{company.name}</span><small>{rows.length} {rows.length === 1 ? 'proyecto' : 'proyectos'}</small><span className="client-progress-stage">Incidencia crítica en Diio · {company.criticalIncident ?? 'Sin dato'}</span></summary>
        <div className="client-progress-body">
          <dl className="client-progress-signals">
            <Signal label="CS de la empresa" value={company.csm} missing="Sin CS asignado" />
            <Signal label="¿Se reportó una incidencia crítica?" value={company.criticalIncident} />
            <Signal label="Último motivo de incidencia crítica" value={company.lastCriticalIncidentReason} />
          </dl>
          <footer><HubSpotLink portalId={portalId} object="0-2" id={company.id} /></footer>
          {rows.map(project => <Project key={project.id} project={project} company={company} portalId={portalId} />)}
        </div>
      </details>)}
      {!companies.length && <p className="empty-state">No hay empresas con proyectos vinculados para estos filtros.</p>}
    </>}
  </main>;
}
