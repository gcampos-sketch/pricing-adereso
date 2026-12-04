import { useState } from 'react';
import { ArrowUpRight, ChevronDown, CircleAlert, CircleCheck, CircleHelp, Info, LayoutGrid, Milestone, OctagonAlert, RefreshCw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { RoleFilter } from '@/lib/owner-roles';
import { pipelineLocalDay } from '@/lib/pipeline-cohorts';
import { ACTIVE_IMPLEMENTATIONS_ID } from '@/lib/report-navigation';
import {
  deliveryOverdue, groupProjectDelivery, projectBillingChip, projectStageEntry, PROJECT_ADVANCE_LABEL, PROJECT_DELIVERY_LABEL, PROJECT_DELIVERY_STAGES,
  PROJECT_HEALTH_GROUPS, PROJECT_NEXT_PARTIES, PROJECT_TIMELINE_STEPS, PROJECT_WIDGET_STAGES, type ProjectDeliveryReport, type ProjectDeliveryRow,
  type ProjectDeliveryStage, type ProjectHealth,
} from '@/lib/project-delivery';
import './ProjectDelivery.css';

const groupIcons = { blocked: OctagonAlert, risk: CircleAlert, clear: CircleCheck, unreviewed: CircleHelp };
const calendarLabel = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const readLabel = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Coyhaique' });
const dayLabel = (day: string) => calendarLabel.format(new Date(`${day}T00:00:00Z`));
const searchText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('es');

export type ProjectDeliveryScope = { owner: string; ownerName: string; role: RoleFilter; matchesType: (deal: Pick<ProjectDeliveryRow, 'segment'>) => boolean };

export function ProjectDeliveryView({ report, owner, ownerName, role, matchesType, refreshing, failedRefresh, onRefresh }: ProjectDeliveryScope & {
  report: ProjectDeliveryReport; refreshing: boolean; failedRefresh?: boolean; onRefresh: () => void;
}) {
  const [view, setView] = useState<'widgets' | 'timeline'>('widgets');
  const [selected, setSelected] = useState<ProjectHealth | null>(null);
  const [stage, setStage] = useState('all');
  const [pm, setPm] = useState('all');
  const [nextParty, setNextParty] = useState('all');
  const [term, setTerm] = useState('');
  const today = pipelineLocalDay(report.readAt);
  const timeline = view === 'timeline';
  const stages: readonly ProjectDeliveryStage[] = timeline ? PROJECT_DELIVERY_STAGES : PROJECT_WIDGET_STAGES;
  const scoped = report.rows.filter(project => stages.includes(project.stage) && (owner === 'team' || project.ownerId === owner) && matchesType(project));
  const managers = [...new Set(scoped.flatMap(project => project.pm ? [project.pm] : []))].sort((a, b) => a.localeCompare(b, 'es'));
  const activePm = pm === 'unassigned' || managers.includes(pm) ? pm : 'all';
  const needle = searchText(term);
  const matching = scoped.filter(project => (activePm === 'all' || (activePm === 'unassigned' ? !project.pm : project.pm === activePm)) &&
    (nextParty === 'all' || (project.nextParty ?? 'unassigned') === nextParty) &&
    (!needle || searchText([project.name, project.owner, project.pm, project.csm, project.onboarder, ...project.products].join(' ')).includes(needle)));
  const grouped = groupProjectDelivery(timeline || stage === 'all' ? matching : matching.filter(project => project.stage === stage), today);
  const visible = PROJECT_HEALTH_GROUPS.filter(group => !selected || selected === group.id);
  const visibleProjects = visible.flatMap(health => grouped[health.id].map(project => ({ project, health })));
  const count = visibleProjects.filter(({ project }) => stage === 'all' || project.stage === stage).length;
  const isFiltered = Boolean(selected || term || stage !== 'all' || activePm !== 'all' || nextParty !== 'all');
  const risksAssessed = scoped.filter(project => project.launchRisk !== null).length;
  const reset = () => { setSelected(null); setStage('all'); setPm('all'); setNextParty('all'); setTerm(''); };
  const showWidgets = () => {
    if (!PROJECT_WIDGET_STAGES.some(value => value === stage)) setStage('all');
    setView('widgets');
  };

  return <section className="pulse-section project-delivery" aria-labelledby={ACTIVE_IMPLEMENTATIONS_ID}>
    <header className="pulse-section-head project-delivery-header">
      <div>
        <h2 id={ACTIVE_IMPLEMENTATIONS_ID} className="pulse-h2">Implementaciones activas</h2>
        <p className="pulse-section-context">Cartera actual · {ownerName}{role === 'all' ? '' : ` · ${role}`} · {timeline ? 'Etapas 6.1, 6.2 y 7' : 'Etapas 6.2 y 7'}</p>
      </div>
      <div className="project-delivery-tools">
        <span title="Fecha de lectura del CRM">{readLabel.format(new Date(report.readAt))}</span>
        <Popover>
          <PopoverTrigger asChild><Button variant="ghost" size="icon" aria-label="Cómo se agrupa la cartera"><Info size={16} aria-hidden="true" /></Button></PopoverTrigger>
          <PopoverContent align="end" className="project-delivery-method">
            <strong>Cómo se agrupa la cartera</strong>
            <p>Widgets muestra Proyecto en desarrollo y Marcha blanca. La línea de tiempo reúne cada negocio bajo su etapa actual e incluye Deal Warning. Las fechas de entrada vienen de HubSpot.</p>
            <p>Bloqueados usa el estado SSPP. En riesgo incluye la alerta de salida y las fechas objetivo vencidas de negocios que siguen en 6.2 sin fecha de inicio del servicio vigente. Sin riesgo reportado requiere una evaluación explícita.</p>
            <p>La fecha de entrega estimada viene del CRM SSPP. Los pendientes y el próximo hito corresponden al último valor guardado en cada campo de reunión.</p>
          </PopoverContent>
        </Popover>
        <Button variant="ghost" size="icon" onClick={onRefresh} disabled={refreshing} aria-label="Actualizar implementaciones">
          <RefreshCw size={16} aria-hidden="true" className={refreshing ? 'project-delivery-refreshing' : undefined} />
        </Button>
      </div>
    </header>

    {failedRefresh && <p className="project-delivery-refresh-note" role="status">No se pudo actualizar. Se muestra la última lectura completa.</p>}
    <div className="project-delivery-view-switch" role="group" aria-label="Vista de implementaciones">
      <button type="button" aria-pressed={!timeline} onClick={showWidgets}><LayoutGrid size={15} aria-hidden="true" />Widgets</button>
      <button type="button" aria-pressed={timeline} onClick={() => setView('timeline')}><Milestone size={16} aria-hidden="true" />Línea de tiempo</button>
    </div>

    {!timeline && <div className="project-delivery-overview" role="group" aria-label="Filtrar por estado de implementación">
      {PROJECT_HEALTH_GROUPS.map(group => {
        const Icon = groupIcons[group.id];
        return <button key={group.id} type="button" data-tone={group.tone} aria-pressed={selected === group.id}
          onClick={() => setSelected(selected === group.id ? null : group.id)}>
          <Icon size={20} aria-hidden="true" />
          <strong>{grouped[group.id].length}</strong>
          <span>{group.label}</span>
        </button>;
      })}
    </div>}

    <div className="project-delivery-toolbar">
      <label className="project-delivery-search">
        <Search size={16} aria-hidden="true" />
        <input type="search" aria-label="Buscar proyectos, responsables o productos" placeholder="Buscar proyecto, PM o producto" value={term} onChange={event => setTerm(event.target.value)} />
      </label>
      <label><span>Etapa</span><select value={stage} onChange={event => setStage(event.target.value)}>
        <option value="all">{timeline ? 'Todas' : 'Ambas'}</option>
        {stages.map(value => <option key={value} value={value}>{PROJECT_DELIVERY_LABEL[value]}</option>)}
      </select></label>
      {timeline && <label><span>Estado</span><select value={selected ?? ''} onChange={event => setSelected((event.target.value || null) as ProjectHealth | null)}>
        <option value="">Todos</option>
        {PROJECT_HEALTH_GROUPS.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
      </select></label>}
      <label className="project-delivery-pm"><span>PM</span><select value={activePm} onChange={event => setPm(event.target.value)}>
        <option value="all">Todos</option>
        <option value="unassigned">Sin PM registrado</option>
        {managers.map(manager => <option key={manager} value={manager}>{manager}</option>)}
      </select></label>
      <label className="project-delivery-next-party"><span>Próxima acción</span><select value={nextParty} onChange={event => setNextParty(event.target.value)}>
        <option value="all">Cualquiera</option>
        {[...PROJECT_NEXT_PARTIES.values()].map(party => <option key={party} value={party}>{party}</option>)}
        <option value="unassigned">Sin registro</option>
      </select></label>
      {isFiltered && <button className="cell-button filter-clear" type="button" onClick={reset}>Limpiar filtros</button>}
    </div>

    <p className="project-delivery-coverage" role="status">
      <span>{count} de {scoped.length} proyectos</span>
      <span>{risksAssessed} con evaluación de salida registrada</span>
    </p>

    {timeline ? <ol className="project-timeline" aria-label="Negocios por etapa actual">
      {PROJECT_TIMELINE_STEPS.map(step => {
        const projects = visibleProjects.filter(({ project }) => project.stage === step.stage);
        const hidden = stage !== 'all' && stage !== step.stage;
        return <li key={step.stage} className="project-timeline-lane">
          <h3 className="project-timeline-heading">
            <button type="button" className="project-timeline-stage" aria-pressed={stage === step.stage}
              onClick={() => setStage(stage === step.stage ? 'all' : step.stage)}>
              <span className="project-timeline-stage-code">{step.code}</span>
              <span className="project-timeline-stage-copy">
                <span className="project-timeline-stage-name">{step.label}</span>
                <span className="project-timeline-count">{projects.length} {projects.length === 1 ? 'negocio' : 'negocios'}</span>
              </span>
            </button>
          </h3>
          {hidden ? <p className="project-timeline-empty">Fuera del filtro de etapa</p> : projects.length
            ? <ul className="project-timeline-deals">
              {projects.map(({ project, health }) => <li key={project.id}>
                <ProjectTimelineCard project={project} health={health} entry={projectStageEntry(project, step, today)} today={today} />
              </li>)}
            </ul>
            : <p className="project-timeline-empty">Sin negocios en esta etapa</p>}
        </li>;
      })}
    </ol> : count === 0 ? <p className="empty-state">
      {scoped.length ? 'Sin proyectos para estos filtros.' : 'No hay negocios en estas etapas para el alcance seleccionado.'}
    </p> : visible.map(group => grouped[group.id].length > 0 && <div className="project-delivery-group" data-tone={group.tone} key={group.id}>
      <h3 className="pulse-h3"><span aria-hidden="true" />{group.label} <small>{grouped[group.id].length}</small></h3>
      {grouped[group.id].map(project => <ProjectDeliveryCard key={project.id} project={project} today={today} />)}
    </div>)}
  </section>;
}

function ProjectTimelineCard({ project, today, health, entry }: {
  project: ProjectDeliveryRow; today: string; health: typeof PROJECT_HEALTH_GROUPS[number]; entry: string | null;
}) {
  const HealthIcon = groupIcons[health.id];
  const update = project.blocker ?? project.advanceAndMilestone;
  return <article className="project-timeline-card" data-tone={health.tone}>
    <div className="project-timeline-card-body">
      <p className="project-timeline-card-status">
        <span><HealthIcon size={13} aria-hidden="true" />{health.id === 'blocked' ? 'Bloqueado' : health.label}</span>
        {entry && <span>Entró el <time dateTime={entry}>{dayLabel(entry)}</time></span>}
      </p>
      <ProjectName project={project} />
      {project.products.length > 0 && <p className="project-delivery-meta">{project.products.join(' · ')}</p>}
      <ProjectBilling project={project} />
      <ProjectPeople project={project} />
      {project.nextParty && <p className="project-timeline-next">Próxima acción · <strong>{project.nextParty}</strong></p>}
      {update && <p className="project-delivery-excerpt">{update}</p>}
    </div>
    <ProjectDetails project={project} timelineDay={today} />
  </article>;
}

function ProjectName({ project }: { project: ProjectDeliveryRow }) {
  return <a className="project-delivery-name" href={project.url} target="_blank" rel="noreferrer">{project.name} <ArrowUpRight size={15} aria-hidden="true" /></a>;
}

function ProjectPeople({ project }: { project: ProjectDeliveryRow }) {
  return <dl className="project-delivery-people">
    <div><dt>PM</dt><dd>{project.pm || 'Sin registrar'}</dd></div>
    <div><dt>CSM</dt><dd>{project.csm || 'Sin registrar'}</dd></div>
    <div><dt>Onboarder</dt><dd>{project.onboarder || 'Sin registrar'}</dd></div>
  </dl>;
}

function ProjectBilling({ project, full = false }: { project: ProjectDeliveryRow; full?: boolean }) {
  const entries = [
    [full ? 'Setup / OTF' : 'Setup', project.setupBillingStatus],
    ['Primer MRR', project.mrrBillingStatus],
  ] as const;
  return <dl className="project-delivery-billing" aria-label="Estado de pago" data-full={full || undefined}>
    {entries.map(([label, status]) => {
      const chip = projectBillingChip(status);
      return <div key={label} data-payment-tone={full ? undefined : chip.tone}>
        <dt>{label}</dt>
        <dd title={full ? undefined : status ?? undefined}>{full && status ? status : chip.label}</dd>
      </div>;
    })}
  </dl>;
}

function ProjectDeliveryCard({ project, today }: { project: ProjectDeliveryRow; today: string }) {
  const late = deliveryOverdue(project, today);
  return <article className="project-delivery-card">
    <div className="project-delivery-row">
      <div>
        <ProjectName project={project} />
        <p className="project-delivery-meta">{PROJECT_DELIVERY_LABEL[project.stage]}</p>
        <p className="project-delivery-products">{project.products.length ? project.products.join(' · ') : 'Productos sin registrar'}</p>
        <ProjectBilling project={project} />
      </div>
      <ProjectPeople project={project} />
      <div className="project-delivery-next">
        <strong>{project.advanceStatus ? PROJECT_ADVANCE_LABEL[project.advanceStatus] : 'Avance SSPP sin registrar'}</strong>
        {project.advanceAndMilestone && <p className="project-delivery-excerpt">{project.advanceAndMilestone}</p>}
        <p className="project-delivery-meta" data-late={late || undefined}>
          {project.targetDelivery ? <>Entrega estimada · <time dateTime={project.targetDelivery}>{dayLabel(project.targetDelivery)}</time></> : 'Entrega estimada sin fecha'}
          {late && ' · Vencida'}
        </p>
      </div>
      <div className="project-delivery-blocker">
        <strong>{project.nextParty ? `Próxima acción · ${project.nextParty}` : 'Siguiente responsable por confirmar'}</strong>
        {project.blocker && <p className="project-delivery-excerpt">{project.blocker}</p>}
        {project.launchRisk === true && <p className="project-delivery-meta" data-late="true">Salida a producción en riesgo</p>}
      </div>
    </div>
    <ProjectDetails project={project} />
  </article>;
}

function ProjectDetails({ project, timelineDay }: { project: ProjectDeliveryRow; timelineDay?: string }) {
  const stageEntries = timelineDay
    ? PROJECT_TIMELINE_STEPS.map(step => ({ label: `Entrada a ${step.code}`, day: projectStageEntry(project, step, timelineDay) }))
    : [{ label: 'Entrada a 6.2', day: project.developmentEntry }, { label: 'Entrada a Marcha blanca', day: project.rolloutEntry }];
  const entries = [
    { label: 'Kickoff', day: project.kickoff },
    ...stageEntries,
    { label: 'Entrega estimada', day: project.targetDelivery },
    { label: 'Fecha registrada de entrega', day: project.recordedDelivery },
    { label: 'Inicio del servicio', day: project.serviceStart },
  ];
  return <details className="project-delivery-detail">
      <summary>Hitos y pendientes <ChevronDown size={14} aria-hidden="true" /></summary>
      <div className="project-delivery-detail-content">
        <dl className="project-delivery-milestones" aria-label="Hitos registrados en HubSpot">
          {entries.map(({ label, day }) => <div key={label}><dt>{label}</dt><dd>{day ? <time dateTime={day}>{dayLabel(day)}</time> : 'Sin fecha'}</dd></div>)}
        </dl>
        <ProjectBilling project={project} full />
        {project.portalStep || project.onboardingStep || project.owner || project.csmSource ? <p className="project-delivery-meta project-delivery-evidence">
          {[project.owner && `Comercial: ${project.owner}`, project.portalStep && `Portal cliente: ${project.portalStep}`,
            project.onboardingStep && `Onboarding: ${project.onboardingStep}`,
            project.csmSource === 'company' ? 'CSM de la empresa asociada' : project.csmSource === 'deal' ? 'CSM del negocio' : null].filter(Boolean).join(' · ')}
        </p> : null}
        <div className="project-delivery-notes">
          <div><h4>Avance y próximo hito</h4><p>{project.advanceAndMilestone || 'Sin registro de reunión'}</p></div>
          <div><h4>Riesgo o bloqueo</h4><p>{project.blocker || 'Sin motivo registrado'}</p></div>
          <div><h4>Pendientes de Adereso</h4><p>{project.aderesoPending || 'Sin registro de reunión'}</p></div>
          <div><h4>Pendientes del cliente</h4><p>{project.customerPending || 'Sin registro de reunión'}</p></div>
        </div>
      </div>
  </details>;
}
