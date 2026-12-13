import { deliveryFields } from '@/lib/diio-use-cases';
import { DiioDetail } from './DiioDetail';
import { DiioSource } from './DiioSource';
import { roleOfOwner } from '@/lib/owner-roles';
import { CLIENT_PROGRESS_STAGES, type ClientProgressProject } from '@/lib/client-progress';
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

export function ProjectPeople({ record }: { record: ClientProgressProject }) {
  const project = record.delivery;
  const signed = record.entries[CLIENT_PROGRESS_STAGES[0].id];
  const steps = [
    { role: roleOfOwner(record.ownerId) ?? 'Comercial', name: record.owner,
      status: signed ? 'Entrada a E6 · ' + dayLabel(signed) : 'Sin fecha de E6' },
    { role: 'PM', name: record.pm, field: project.advanceStatus && deliveryFields.sspp_estado_del_avance,
      status: project.advanceStatus ? PROJECT_ADVANCE_LABEL[project.advanceStatus] : record.projectStatus || 'Sin avance registrado' },
    { role: 'Onboarder', name: project.onboarder, field: record.onboarding && deliveryFields.diio_resultado_onboarding,
      status: record.onboarding || project.onboardingStep || 'Sin etapa registrada' },
    { role: 'CS', name: project.csm, field: record.handoff && deliveryFields.estado_del_traspaso_a_cs,
      status: 'Traspaso · ' + (record.handoff || 'Sin confirmar') },
  ];
  return <dl className="cp-journey" aria-label="Responsables y avance">
    {steps.map(step => <div key={step.role}>
      <dt>{step.role}</dt>
      <dd>{step.name || 'Sin asignar'}</dd>
      <dd>{step.status}{step.field && <DiioSource field={step.field} />}</dd>
    </div>)}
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

export function ProjectDeliveryCard({ record, today, meta, children }: {
  record: ClientProgressProject; today: string; meta: ReactNode; children: ReactNode;
}) {
  const project = record.delivery;
  const late = deliveryOverdue(project, today);
  const pending = project.nextParty === 'Cliente' ? project.customerPending :
    project.nextParty === 'Adereso' ? project.aderesoPending : null;
  const action = pending || project.advanceAndMilestone;
  return <article className="project-delivery-card">
    <div className="project-delivery-row">
      <div><ProjectName project={project} /><DiioDetail id={project.id} name={project.name} /><div className="project-delivery-meta">{meta}</div></div>
      <div className="cp-target" data-late={late || undefined}>
        <span>{project.targetDelivery ? <>Entrega estimada · <time dateTime={project.targetDelivery}>{dayLabel(project.targetDelivery)}</time></> : 'Entrega sin fecha'}
          {late && ' · Vencida'}</span>
        {project.launchRisk === true && <div data-signal="warning">Salida en riesgo<DiioSource field={deliveryFields.sspp_fecha_de_salida_a_produccion_en_riesgo} /></div>}
      </div>
    </div>
    <ProjectPeople record={record} />
    {(project.nextParty || action || project.blocker) && <div className="cp-actions">
      {(project.nextParty || action) && <div>
        <strong>{pending ? 'Pendiente' : 'Próximo avance'}{project.nextParty && ' · ' + project.nextParty}<DiioSource field={project.nextParty ? deliveryFields.sspp_de_quien_depende_el_proximo_avance : deliveryFields.sspp_avance_verificado_y_proximo_hito} /></strong>
        {action && <p className="project-delivery-excerpt">{action}</p>}
      </div>}
      {project.blocker && <div><strong>Riesgo o bloqueo<DiioSource field={deliveryFields.sspp_motivo_del_riesgo_o_bloqueo} /></strong>
        <p className="project-delivery-excerpt">{project.blocker}</p></div>}
    </div>}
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
      <summary>Hitos, pendientes y pagos <ChevronDown size={14} aria-hidden="true" /></summary>
      <div className="project-delivery-detail-content">
        <dl className="project-delivery-milestones" aria-label="Hitos registrados en HubSpot">
          {entries.map(({ label, day }) => <div key={label}><dt>{label}</dt><dd>{day ? <time dateTime={day}>{dayLabel(day)}</time> : 'Sin fecha'}</dd></div>)}
        </dl>
        <ProjectBilling project={project} full />
        <p className="project-delivery-meta project-delivery-evidence">
          {[project.products.join(' · '), project.portalStep && 'Portal cliente · ' + project.portalStep,
            project.csmSource === 'company' ? 'CS de la empresa asociada' : project.csmSource === 'deal' ? 'CS del negocio' : null].filter(Boolean).join(' · ')}
        </p>
        {open && children}
      </div>
  </details>;
}
