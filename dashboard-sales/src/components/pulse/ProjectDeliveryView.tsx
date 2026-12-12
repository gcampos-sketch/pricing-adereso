import { useState, type ReactNode } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import type { RoleFilter } from '@/lib/owner-roles';
import {
  deliveryOverdue, projectBillingChip, PROJECT_ADVANCE_LABEL, type PortfolioRow, type ProjectDeliveryRow,
} from '@/lib/project-delivery';
import './ProjectDelivery.css';

const calendarLabel = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const dayLabel = (day: string) => calendarLabel.format(new Date(`${day}T00:00:00Z`));
export type ProjectDeliveryScope = { owner: string; ownerName: string; role: RoleFilter; matchesType: (deal: Pick<ProjectDeliveryRow, 'segment'>) => boolean };

function ProjectName({ project }: { project: PortfolioRow }) {
  return <a className="project-delivery-name" href={project.url} target="_blank" rel="noreferrer">{project.name} <ArrowUpRight size={15} aria-hidden="true" /></a>;
}

function ProjectPeople({ project }: { project: PortfolioRow }) {
  return <dl className="project-delivery-people">
    <div><dt>PM</dt><dd>{project.pm || 'Sin registrar'}</dd></div>
    <div><dt>CSM</dt><dd>{project.csm || 'Sin registrar'}</dd></div>
    <div><dt>Onboarder</dt><dd>{project.onboarder || 'Sin registrar'}</dd></div>
  </dl>;
}

function ProjectBilling({ project, full = false }: { project: PortfolioRow; full?: boolean }) {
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

export function ProjectDeliveryCard({ project, today, meta, children }: {
  project: PortfolioRow; today: string; meta: ReactNode; children: ReactNode;
}) {
  const late = deliveryOverdue(project, today);
  return <article className="project-delivery-card">
    <div className="project-delivery-row">
      <div>
        <ProjectName project={project} />
        <p className="project-delivery-meta">{meta}</p>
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
    <ProjectDetails project={project}>{children}</ProjectDetails>
  </article>;
}

function ProjectDetails({ project, children }: { project: PortfolioRow; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const entries = [
    { label: 'Kickoff', day: project.kickoff },
    { label: 'Entrega estimada', day: project.targetDelivery },
    { label: 'Fecha registrada de entrega', day: project.recordedDelivery },
    { label: 'Inicio del servicio', day: project.serviceStart },
  ];
  return <details className="project-delivery-detail" onToggle={event => setOpen(event.currentTarget.open)}>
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
        {open && children}
      </div>
  </details>;
}
