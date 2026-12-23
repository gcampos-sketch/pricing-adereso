import { DiioSource } from './DiioSource';
import { CaseFilter } from './UseCases';
import { DiioDetail, DiioCompanyWidget } from './DiioDetail';
import { caseCombination, deliveryFields, kpiFields, matchesCase } from '@/lib/diio-use-cases';
import { PROJECT_ADVANCE_LABEL } from '@/lib/project-delivery';
import { Fragment, useId, useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Pin, PinOff, List, LayoutGrid, Columns3, X, MessageCircle, Camera, Mail, Globe, Users, AtSign, Briefcase, Share2 } from 'lucide-react';
import { getClientProgressMeetings } from '@/lib/client-progress.functions';
import { useClientProgressPins } from './useClientProgressPins';
import {
  CLIENT_PROGRESS_STAGES, type ClientProgressCompany, type ClientProgressProject, type ClientProgressReport,
} from '@/lib/client-progress';
import { roleOfOwner, roleOwnerIds, type RoleFilter } from '@/lib/owner-roles';
import { ClientSupportActivity } from './ClientSupportActivity';
import { ClientProgressMatrix } from './ClientProgressMatrix';
import { IN_PROGRESS_STAGES, matchesProgressView, matchesProjectStage, portfolioMrr } from '@/lib/client-progress';
import { ACTIVE_IMPLEMENTATIONS_ID } from '@/lib/report-navigation';
import { deliveryOverdue, developmentHealth, PROJECT_HEALTH_GROUPS, PROJECT_NEXT_PARTIES, projectViabilityTone as tone } from '@/lib/project-delivery';
import { ProjectPeople, ProjectDeliveryCard, type ProjectDeliveryScope } from './ProjectDeliveryView';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Close as PopoverClose } from '@radix-ui/react-popover';
import { companyHealthTone as healthTone, adoboRiskIndicator, compareCompanyHealth, companyListSortOptions, compareCompanyList, type CompanyHealthSource, type CompanyListSort } from '@/lib/company-health-view';
import { ClientCommandCenter, ClientPriorityTable, CompanySentimentBadge } from './ClientCommandCenter';
import { matchesCompanyFilter, type CompanyFilter } from '@/lib/client-command';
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

function Signal({ label, value, missing, diio }: {
  label: string; value?: ReactNode; missing?: string; diio?: boolean;
}) {
  if (value == null && !missing) return null;
  return <div><dt>{label}{diio && value != null && <DiioSource field={label} />}</dt>
    <dd>{typeof value === 'string' && (value.length > 140 || value.split('\n').length > 3)
      ? <details className="cp-note"><summary>{value.replace(/\s+/g, ' ').slice(0, 105)}…</summary>{value}</details>
      : value ?? missing}</dd></div>;
}

function StartReconstruction({ value }: { value: NonNullable<ClientProgressProject['startReconstruction']> }) {
  const recorded = new Date(value.recordedAt).toLocaleDateString('es-CL', { timeZone: 'America/Coyhaique' });
  return <details className="cp-note">
    <summary>{value.status}</summary>
    <p>{value.reason}</p>
    <small title={'Negocio · ' + value.source}>Reconstrucción cualitativa registrada el {recorded}. No es un puntaje histórico.</small>
  </details>;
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
      <span>{project.name} <HealthSummary project={project} /> {project.viability && <small data-signal={tone(project.viability)}>Salida · {project.viability}<DiioSource field={deliveryFields.diio_status_puesta_en_marcha_proyecto} /></small>}
        {company?.criticalIncident === 'Sí' && <small data-signal="critical">Incidencia crítica<DiioSource /></small>}</span>
      <small>{company?.name ?? (project.companyAssociation === 'ambiguous' ? 'Empresa por confirmar' : 'Sin empresa vinculada')}</small>
      <span className="client-progress-stage">{stage?.code} {stage?.label}</span>
    </summary>
    <ProjectBody project={project} company={company} portalId={portalId} />
  </details></div>;
}

function OpportunityPanel({ fields, account = false }: {
  fields: ClientProgressProject['opportunity']; account?: boolean;
}) {
  const health = fields?.find(f => f.label.startsWith('Salud de la '));
  const details = fields?.filter(f => f !== health) ?? [];
  const title = account ? 'Retención y expansión' : 'Negociación comercial';
  return <section className="cp-opportunity" aria-label={'Diio Oportunidades · '+title}>
    <header><strong>Diio Oportunidades</strong><span>{title}</span>
      {health && <b>{health.value}</b>}
      {!fields?.length && <span>Sin datos en HubSpot</span>}
    </header>
    {details.length > 0 && <dl className="client-progress-signals">
      {details.map(item => <Signal key={item.label} label={item.label} value={item.value} />)}
    </dl>}
  </section>;
}

function HealthSummary({ project }: { project: ClientProgressProject }) {
  const h = project.implementation;
  if (!h || matchesProgressView(project.stage, 'companies')) return null;
  const score = h.adobo_salud_implementacion;
  const based = h.adobo_salud_implementacion_basada_en_diio;
  const risk = h.adobo_nivel_de_riesgo_implementacion;
  const signal = risk === 'Alto' ? 'critical' : risk === 'Medio' ? 'warning' : risk === 'Bajo' ? 'ok' : undefined;
  return <>
    <small title="Adobo independiente · adobo_salud_implementacion" data-signal={signal}>Adobo · {score ? score + '/100' : 'Por validar'}</small>
    <small title="Adobo basado en reuniones SSPP de Diio · adobo_salud_implementacion_basada_en_diio">Adobo con Diio · {based ? based + '/100' : 'Sin dato'}</small>
  </>;
}

function ImplementationPanel({ project }: { project: ClientProgressProject }) {
  const h = project.implementation;
  const archived = matchesProgressView(project.stage, 'companies');
  if (!h) return null;
  const rawDate = h.ultima_actualizacion_de_salud;
  const at = rawDate && new Date(/^\d{13}$/.test(rawDate) ? Number(rawDate) : rawDate);
  const meeting = at && Number.isFinite(at.valueOf())
    ? new Intl.DateTimeFormat('es-CL', {dateStyle:'medium', timeStyle:'short', timeZone:'America/Coyhaique'}).format(at) : null;
  const series = [
    { label:'Adobo independiente', score:'adobo_salud_implementacion', trend:'adobo_tendencia_salud_implementacion',
      reason:'adobo_motivo_salud_implementacion', change:'adobo_motivo_cambio_salud_implementacion' },
    { label:'Adobo basado en Diio', score:'adobo_salud_implementacion_basada_en_diio', trend:'adobo_tendencia_salud_implementacion_diio',
      reason:'motivo_del_score_de_implementacion', change:'adobo_motivo_cambio_salud_implementacion_diio' },
  ] as const;
  const native = h.score_de_salud_de_implementacion;
  return <section className="cp-opportunity" aria-label="Salud de implementación">
    <header><strong>{archived ? 'Implementación al iniciar el servicio' : 'Salud de implementación'}</strong>
      <span title="Negocio · score_de_salud_de_implementacion">{archived ? 'Campo histórico de Diio' : 'Campo de Diio'} · {native ? native + '/100' : 'Sin dato'}</span>
    </header>
    <dl className="client-progress-signals">
      {series.map(({ label, score, trend, reason, change }) => {
        const direction = h[trend];
        const signal = direction === 'Mejora' ? 'ok' : direction === 'Empeora' ? 'critical' : undefined;
        return <div key={score}>
          <dt title={'Negocio · ' + score}>{label}</dt>
          <dd><strong>{h[score] ? h[score] + '/100' : 'Sin evaluación'}</strong>
            {direction && <> · <span title={'Negocio · ' + trend} data-signal={signal}>{direction}</span></>}
          </dd>
          {score === 'adobo_salud_implementacion' && h.adobo_nivel_de_riesgo_implementacion &&
            <dd title="Negocio · adobo_nivel_de_riesgo_implementacion">Riesgo · {h.adobo_nivel_de_riesgo_implementacion}</dd>}
          {score === 'adobo_salud_implementacion_basada_en_diio' && meeting &&
            <dd title="Negocio · ultima_actualizacion_de_salud">Reunión SSPP · {meeting}</dd>}
          <dt style={{marginTop:8}} title={'Negocio · ' + reason}>Motivo de salud</dt>
          <dd>{h[reason] || 'Sin motivo registrado'}</dd>
          {h[change] && <><dt style={{marginTop:8}} title={'Negocio · ' + change}>Último cambio registrado</dt><dd>{h[change]}</dd></>}
        </div>;
      })}
    </dl>
  </section>;
}

function ProjectBody({ project, company, portalId, compact }: ProjectRow & { portalId: string; compact?: boolean }) {
  return <div className="client-progress-body">
      {!compact && <ProjectPeople record={project} />}
      <ImplementationPanel project={project} />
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
        {!compact && <Signal label="Kickoff" value={project.kickoff && dateLabel(project.kickoff)} />}
        {!compact && <Signal label="Entrega estimada" value={project.targetDelivery && dateLabel(project.targetDelivery)} />}
        {matchesProgressView(project.stage,'companies') && <Signal label="Salud al iniciar servicio" value={project.startHealth ?? null} />}
        {matchesProgressView(project.stage,'companies') && project.startReconstruction && <Signal label="Reconstrucción posterior"
          value={<StartReconstruction value={project.startReconstruction} />} />}
        <Signal label="Estado del proyecto · HubSpot" value={project.projectStatus} />
        <Signal label="Etapa de onboarding" value={project.delivery.onboardingStep} />
        <Signal label="Salud de la empresa · CS" value={company?.health} />
        <Signal label="Plan Bot" value={project.botPlan} />
        {!compact && <Signal label="Productos a contratar" value={project.products.join(', ') || null} />}
      </dl>
      <dl className="client-progress-signals">
        {project.delivery.advanceStatus && <Signal diio label={deliveryFields.sspp_estado_del_avance}
          value={PROJECT_ADVANCE_LABEL[project.delivery.advanceStatus]} />}
        <Signal diio label={deliveryFields.sspp_avance_verificado_y_proximo_hito} value={project.delivery.advanceAndMilestone} />
        <Signal diio label={deliveryFields.sspp_motivo_del_riesgo_o_bloqueo} value={project.delivery.blocker} />
        <Signal diio label="Pendientes de Adereso" value={project.delivery.aderesoPending} />
        <Signal diio label="Pendientes del cliente" value={project.delivery.customerPending} />
        {!compact && <Signal diio label={deliveryFields.sspp_de_quien_depende_el_proximo_avance} value={project.delivery.nextParty} />}
        <Signal diio label={deliveryFields.sspp_fecha_de_salida_a_produccion_en_riesgo} value={project.delivery.launchRisk == null ? null : project.delivery.launchRisk ? 'Sí' : 'No'} />
        <Signal diio label={deliveryFields.diio_status_puesta_en_marcha_proyecto} value={project.viability} />
        <Signal diio label="Motivo de viabilidad" value={project.viabilityReason} />
        <Signal diio label="Resumen de onboarding" value={project.onboardingSummary} />
        <Signal diio label="Adopción de la empresa" value={company?.adoption} />
        <Signal diio label="Retención de la empresa" value={company?.retention} />
        <Signal diio label="Plan de acción de CS" value={company?.riskPlan} />
      </dl>
      <dl className="client-progress-signals">
        <Signal diio label="Casos de uso" value={project.useCases && caseCombination(project)} />
        <Signal diio label="Conversaciones base" value={project.diio?.volume} />
        <Signal diio label="Canales a conectar" value={project.channels.join(', ') || null} />
        {Object.entries(kpiFields).map(([key, label]) => <Signal diio key={key} label={label} value={project.kpi?.[key]} />)}
      </dl>
      <OpportunityPanel fields={project.opportunity} />
      <DiioDetail id={project.id} name={project.name} />
      {company && !matchesProgressView(project.stage, 'companies') && <DiioDetail id={project.id} companyId={company.id} name={company.name} />}
      <ClientSupportActivity kind="deal" id={project.id} />
      <footer>
        <HubSpotLink portalId={portalId} object="0-3" id={project.id} />
      </footer>
    </div>;
}

type ProjectRow = { project: ClientProgressProject; company: ClientProgressCompany | undefined };
type AccountGroup = { company: ClientProgressCompany; rows: ClientProgressProject[]; products: string[] };

const channelIcons = {
  whatsapp: MessageCircle, facebook: Users, instagram: Camera, x: AtSign,
  email: Mail, chatweb: Globe, linkedin: Briefcase,
};

function CompanyOfferings({ company, products }: { company: ClientProgressCompany; products: string[] }) {
  const channels = company.channels ?? [];
  return <span className="cp-account-offerings">
    <span className="cp-offering-row">
      <small title="HubSpot · Empresa: canales_conectados">Canales</small>
      <span className="cp-offering-items">{channels.length ? channels.map(channel => {
        const Icon = channelIcons[findable(channel) as keyof typeof channelIcons] ?? Share2;
        return <span key={channel} className="cp-channel-chip" title={channel + ' · Empresa: canales_conectados'}><Icon aria-hidden="true" />{channel}</span>;
      }) : <small>Sin dato</small>}</span>
    </span>
    <span className="cp-offering-row">
      <small title="HubSpot · Negocios en servicio: productos_a_contratar">Productos</small>
      <span className="cp-offering-items">{products.length ? products.map(product => <span key={product} className="cp-product-chip" title={product + ' · Negocio: productos_a_contratar'}>{product}</span>) : <small>Sin dato</small>}</span>
    </span>
  </span>;
}

function Transfers({ rows, portalId }: { rows: ClientProgressProject[]; portalId: string }) {
  const [search, setSearch] = useState('');
  const visible = rows.filter(p => findable([p.name,p.pm,p.delivery.csm].join(' ')).includes(findable(search.trim())))
    .sort((a,b) => (b.startDay || '').localeCompare(a.startDay || ''));
  return <details className="cp-more">
    <summary>Traspasos a CS · {rows.length} en servicio</summary>
    <p>Primera entrada a etapa 8 · Última evaluación registrada hasta ese momento. Las reconstrucciones cualitativas posteriores se muestran aparte y no alteran esa foto. La confirmación de CS se muestra por separado.</p>
    <div className="client-progress-filters"><label>Buscar traspaso<input type="search" value={search} placeholder="Proyecto, PM o CS" onChange={e=>setSearch(e.target.value)} /></label></div>
    <div style={{overflow:'auto',maxHeight:420}}>
      <table style={{width:'100%',textAlign:'left',borderSpacing:'12px 10px',fontSize:13}}>
        <thead><tr>{['Proyecto','Inicio','Salud al inicio','Reconstrucción posterior','Traspaso a CS','PM','CS actual'].map(x=><th key={x}>{x}</th>)}</tr></thead>
        <tbody>{visible.map(p=><tr key={p.id}>
          <td><a href={'https://app.hubspot.com/contacts/'+portalId+'/record/0-3/'+p.id} target="_blank" rel="noreferrer">{p.name}</a></td>
          <td>{p.startDay ? dateLabel(p.startDay) : 'Sin fecha'}</td>
          <td><strong>{p.startHealth || 'Sin dato'}</strong></td>
          <td>{p.startReconstruction ? <StartReconstruction value={p.startReconstruction} /> : 'Sin registro'}</td>
          <td>{p.startHandoff || 'Sin confirmar'}</td>
          <td>{p.pm || '—'}</td><td>{p.delivery.csm || '—'}</td>
        </tr>)}</tbody>
      </table>
      {!visible.length && <p>Sin traspasos para esta búsqueda.</p>}
    </div>
  </details>;
}

function AdoboScore({ score, risk, prefix = false }: { score?: string | undefined; risk?: string | undefined; prefix?: boolean }) {
  const indicator = adoboRiskIndicator(risk);
  return <span className="cp-adobo-score" data-health-tone={indicator.tone}
    title={'Adobo · Salud empresa: adobo_salud_empresa; semáforo: adobo_nivel_de_riesgo · ' + indicator.label}>
    <span className="cp-adobo-light" aria-hidden="true" />
    <b>{prefix ? 'Adobo · ' : ''}{score ?? 'Sin calcular'}</b>
  </span>;
}

function AdoboRiskLabel({ risk, primary = false }: { risk?: string | undefined; primary?: boolean }) {
  const indicator = adoboRiskIndicator(risk);
  return <small className={'cp-adobo-risk-label' + (primary ? ' cp-adobo-risk-primary' : '')} data-health-tone={indicator.tone}
    title="Adobo · Nivel de riesgo · Empresa: adobo_nivel_de_riesgo">
    {primary && <span className="cp-adobo-light" aria-hidden="true" />}{indicator.label}
  </small>;
}

function AdoboTrend({ trend }: { trend?: string | undefined }) {
  if (!trend) return null;
  return <small className="adobo-pill cp-adobo-trend" data-state={trend}
    title="Adobo · Tendencia salud · Empresa: adobo_tendencia_salud">{trend === 'Mejora' ? '↗ ' : trend === 'Empeora' ? '↘ ' : '→ '}{trend}</small>;
}

function CompanyReasonPreview({ company }: { company: ClientProgressCompany }) {
  const adoboReason = company.adobo?.find(item => item.label === 'Motivos de riesgo')?.value;
  const adoboChange = company.adobo?.find(item => item.label === 'Motivo del último cambio de salud')?.value;
  const groups = [
    { source: 'Adobo · Salud independiente', reason: adoboReason, change: adoboChange,
      reasonField: 'adobo_motivos_de_riesgo', changeField: 'adobo_motivo_cambio_salud_empresa' },
    { source: 'Diio · Síntesis de Adobo', reason: company.diioHealthReason, change: company.diioHealthChange,
      reasonField: 'diio_motivo_salud_de_la_cuenta', changeField: 'adobo_motivo_cambio_salud_cuenta_diio' },
  ];
  return <span className="cp-company-reason-preview">
    {groups.map(group => <span className="cp-company-reason-group" key={group.source}>
      <small className="cp-company-reason-source">{group.source}</small>
      {group.reason || group.change ? <>
        <span className="cp-company-reason-item" title={group.reasonField + ' · ' + (group.reason || 'Sin motivo registrado')}>
          <small>Motivo de salud</small><span>{group.reason || 'Sin motivo registrado'}</span>
        </span>
        <span className="cp-company-reason-item" title={group.changeField + ' · ' + (group.change || 'Sin cambio documentado')}>
          <small>Último cambio</small><span>{group.change || 'Sin cambio documentado'}</span>
        </span>
      </> : <small className="cp-company-reason-empty">Sin motivos registrados</small>}
    </span>)}
  </span>;
}

function CompanyCard({ company, rows, products, portalId, expanded, pin }: AccountGroup & {
  portalId: string; expanded?: boolean; pin?: PinControl;
}) {
  const [detailOpened, setDetailOpened] = useState(Boolean(expanded));
  const adobo = company.adobo ?? [];
  const score = adobo.find(item => item.label === 'Salud empresa')?.value;
  const risk = adobo.find(item => item.label === 'Nivel de riesgo')?.value;
  const action = adobo.find(item => item.label === 'Acción recomendada')?.value;
  const riskReason = adobo.find(item => item.label === 'Motivos de riesgo')?.value;
  const changeReason = adobo.find(item => item.label === 'Motivo del último cambio de salud')?.value;
  const detail = adobo.filter(item => !['Salud empresa','Acción recomendada','Nivel de riesgo','Tendencia salud','Motivos de riesgo','Motivo del último cambio de salud'].includes(item.label));
  const trend = adobo.find(item => item.label === 'Tendencia salud')?.value;
  const diio = company.opportunity?.find(item => item.label === 'Salud de la cuenta')?.value;
  return <div className="client-progress-card" data-pin={Boolean(pin)}>
    {pin && <PinButton pin={pin} name={company.name} />}
    <details className="client-progress-item" open={expanded} onToggle={e => { if (e.currentTarget.open) setDetailOpened(true); }}>
    <summary>
      <span>{company.name}</span>
      <small>{company.csm || 'Sin CS'} · {rows.length} {rows.length === 1 ? 'negocio en servicio' : 'negocios en servicio'}</small>
      <span className="cp-company-tags">
        <small data-health-tone={healthTone(company.health || 'Sin dato', 'cs')}>Salud CS · {company.health || 'Sin dato'}</small>
        {diio && <small title="Empresa · diio__salud_de_la_cuenta_estado">Diio · {diio}</small>}
        <CompanySentimentBadge value={company.diioSentiment} />
        <AdoboScore score={score} risk={risk} prefix />
        <AdoboRiskLabel risk={risk} />
        <AdoboTrend trend={trend} />
        {company.criticalIncident === 'Sí' && <small data-signal="critical">Incidencia crítica<DiioSource /></small>}
        {company.retention && <small>Retención · {company.retention}<DiioSource /></small>}
        {company.adoption && <small>Adopción · {company.adoption}<DiioSource /></small>}
      </span>
      <CompanyOfferings company={company} products={products} />
    </summary>
    <div className="client-progress-body">
      <section className="cp-opportunity" aria-label="Adobo Salud empresa">
        <header><strong>Adobo Salud empresa</strong><span className="cp-adobo-header"><AdoboScore score={score} risk={risk} /><AdoboRiskLabel risk={risk} /><AdoboTrend trend={trend} /></span></header>
        {action && <div className="adobo-action"><strong>Acción recomendada</strong><p>{action}</p></div>}
        <dl className="client-progress-signals">
          <div><dt title="Adobo · Empresa: adobo_motivos_de_riesgo">Motivos de riesgo</dt><dd>{riskReason ?? 'Sin dato en HubSpot'}</dd></div>
          <div><dt title="Adobo · Empresa: adobo_motivo_cambio_salud_empresa">Motivo del último cambio de salud</dt><dd>{changeReason ?? 'Sin dato en HubSpot'}</dd></div>
        </dl>
        {detail.length > 0 && <dl className="client-progress-signals">
          {detail.map(item =>
            <Signal key={item.label} label={item.label} value={item.value} />)}
        </dl>}
      </section>
      <section className="cp-opportunity" aria-label="Salud de cuenta Diio">
        <header><strong>Salud de cuenta · Diio</strong>
          <span title="Empresa · diio__salud_de_la_cuenta_estado">{diio || 'Sin dato'}</span>
          <span title="Empresa · diio__tendencia_de_salud">{company.opportunity?.find(item => item.label === 'Tendencia')?.value || 'Sin tendencia'}</span>
        </header>
        <dl className="client-progress-signals">
          <div><dt title="Empresa · diio_sentimiento_empresa">Sentimiento Diio</dt><dd><CompanySentimentBadge value={company.diioSentiment} prefix={false} /></dd></div>
          <div><dt title="Empresa · diio_motivo_salud_de_la_cuenta">Motivo de salud · Síntesis de Adobo sobre Diio</dt><dd>{company.diioHealthReason || 'Sin motivo registrado'}</dd></div>
          <div><dt title="Empresa · adobo_motivo_cambio_salud_cuenta_diio">Último cambio · Adobo sobre Diio</dt><dd>{company.diioHealthChange || 'Sin cambio documentado'}</dd></div>
        </dl>
      </section>
      <dl className="client-progress-signals">
        <Signal label="Comercial de la empresa" value={company.owner} missing="Sin comercial asignado" />
        <Signal label="CS de la empresa" value={company.csm} missing="Sin CS asignado" />
        <Signal label="Empleados" value={company.employees} />
        <Signal label="MRR neto mensual" value={company.mrrUsd === null ? null : usd.format(company.mrrUsd)} />
      </dl>
      {(detailOpened || expanded) && rows[0] && <DiioCompanyWidget key={company.id} company={company} dealId={rows[0].id} />}
      <ClientSupportActivity kind="company" id={company.id} />
      <footer><HubSpotLink portalId={portalId} object="0-2" id={company.id} /></footer>
      {rows.map(project => <Project key={project.id} project={project} company={company} portalId={portalId} />)}
    </div>
  </details></div>;
}

type CompanyLayout = 'command' | 'list' | 'cards' | 'board';

const companyLayouts = [
  { id: 'command', label: 'Prioridad', Icon: List },
  { id: 'list', label: 'Lista', Icon: List },
  { id: 'cards', label: 'Tarjetas', Icon: LayoutGrid },
  { id: 'board', label: 'Tablero', Icon: Columns3 },
] as const;

const healthSources = [
  { id: 'cs', label: 'Salud CS' },
  { id: 'diio', label: 'Salud Diio' },
  { id: 'adobo', label: 'Riesgo Adobo' },
] as const;

function companyHealth(company: ClientProgressCompany, source: CompanyHealthSource) {
  if (source === 'cs') return company.health?.trim() || 'Sin dato';
  if (source === 'diio') return company.opportunity?.find(item => item.label === 'Salud de la cuenta')?.value.trim() || 'Sin dato';
  return company.adobo?.find(item => item.label === 'Nivel de riesgo')?.value.trim() || 'Sin dato';
}
function CompanyTile({ company, rows, products, portalId, pin }: AccountGroup & { portalId: string; pin: PinControl }) {
  const [open, setOpen] = useState(false);
  const score = company.adobo?.find(item => item.label === 'Salud empresa')?.value;
  const cs = companyHealth(company, 'cs');
  const diio = companyHealth(company, 'diio');
  const risk = companyHealth(company, 'adobo');
  const trend = company.adobo?.find(item => item.label === 'Tendencia salud')?.value;
  return <article className="cp-company-tile">
    <PinButton pin={pin} name={company.name} />
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="cp-company-tile-trigger" aria-label={'Ver detalle de ' + company.name}>
          <strong className="cp-company-name">{company.name}</strong>
          <small className="cp-company-owner">{company.csm || 'Sin CS'} · {rows.length} {rows.length === 1 ? 'negocio' : 'negocios'}</small>
          <span className="cp-company-health-grid">
            <span><small>Salud CS</small><b data-health-tone={healthTone(cs, 'cs')}>{cs}</b></span>
            <span className="cp-adobo-card-metric">
              <small>Adobo</small>
              <AdoboRiskLabel risk={risk} primary />
              <small className="cp-adobo-card-score" title="Adobo · Salud empresa · Empresa: adobo_salud_empresa">{score ?? 'Sin calcular'}</small>
              {trend && <AdoboTrend trend={trend} />}
            </span>
            <span><small>Diio</small><b data-health-tone={healthTone(diio, 'diio')}>{diio}</b></span>
          </span>
          <CompanySentimentBadge value={company.diioSentiment} />
          {company.criticalIncident === 'Sí' && <small className="cp-company-incident" data-signal="critical">Incidencia crítica</small>}
          <CompanyReasonPreview company={company} />
          <CompanyOfferings company={company} products={products} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="cp-company-popup client-progress" aria-label={'Detalle de ' + company.name}>
        <div className="cp-company-popup-toolbar"><strong>Detalle de cuenta</strong><button type="button" onClick={() => setOpen(false)} aria-label="Cerrar detalle"><X aria-hidden="true" /></button></div>
        <CompanyCard company={company} rows={rows} products={products} portalId={portalId} expanded />
      </PopoverContent>
    </Popover>
  </article>;
}

function CompanyPortfolio({ companies, portalId, pinFor, layout, source, listSort }: {
  companies: AccountGroup[]; portalId: string; pinFor: (id: string) => PinControl;
  layout: Exclude<CompanyLayout, 'command'>; source: CompanyHealthSource; listSort: CompanyListSort;
}) {
  const ordered = layout === 'list'
    ? companies.map(group => ({
        group,
        record: {
          name: group.company.name,
          pinned: pinFor(group.company.id).pinned,
          health: {
            cs: companyHealth(group.company, 'cs'),
            diio: companyHealth(group.company, 'diio'),
            adobo: companyHealth(group.company, 'adobo'),
          },
          score: group.company.adobo?.find(item => item.label === 'Salud empresa')?.value ?? null,
        },
      })).sort((a, b) => compareCompanyList(a.record, b.record, listSort)).map(item => item.group)
    : [...companies].sort((a, b) => Number(pinFor(b.company.id).pinned) - Number(pinFor(a.company.id).pinned));
  const card = (group: AccountGroup) => layout === 'list'
    ? <CompanyCard key={group.company.id} {...group} portalId={portalId} pin={pinFor(group.company.id)} />
    : <CompanyTile key={group.company.id} {...group} portalId={portalId} pin={pinFor(group.company.id)} />;
  if (layout !== 'board') return <div className={'cp-company-' + layout}>{ordered.map(card)}</div>;
  const groups = new Map<string, AccountGroup[]>();
  for (const group of ordered) {
    const value = companyHealth(group.company, source);
    groups.set(value, [...(groups.get(value) ?? []), group]);
  }
  const columns = [...groups].sort(([a], [b]) => compareCompanyHealth(a, b, source));
  return <div className="cp-company-board" role="region" aria-label={'Tablero por ' + healthSources.find(item => item.id === source)?.label} tabIndex={0}>
    {columns.map(([value, members]) => <section key={value} className="cp-company-column" data-health-tone={healthTone(value, source)}>
      <h2><span className="cp-health-dot" />{value}<small>{members.length}</small></h2>
      <div>{members.map(card)}</div>
    </section>)}
  </div>;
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
              {[[roleOfOwner(project.ownerId) || 'Comercial', project.owner], ['PM', project.pm],
                ['Onboarder', project.delivery.onboarder], ['CS', project.delivery.csm]].map(([label, name]) =>
                <span key={label}><small>{label}</small>{name ?? 'Sin asignar'}</span>)}
            </td>
            <td className="client-progress-team">
              <HealthSummary project={project} />
              {project.delivery.advanceStatus && <span><small>Estado operativo</small>{PROJECT_ADVANCE_LABEL[project.delivery.advanceStatus]}<DiioSource field={deliveryFields.sspp_estado_del_avance} /></span>}
              {project.viability && <span><small>Viabilidad de salida</small><b data-signal={tone(project.viability)}>{project.viability}</b><DiioSource field={deliveryFields.diio_status_puesta_en_marcha_proyecto} /></span>}
              <span><small>Onboarding</small>{project.onboarding || project.delivery.onboardingStep || 'Sin dato'}{project.onboarding && <DiioSource />}</span>
              <span><small>Traspaso</small>{project.handoff || 'Sin confirmar'}{project.handoff && <DiioSource />}</span>
              {company?.criticalIncident === 'Sí' && <b data-signal="critical">Incidencia crítica<DiioSource /></b>}
              {company?.retention && <span><small>Retención</small>{company.retention}<DiioSource /></span>}
              {company?.health && <span><small>Salud CS</small>{company.health}</span>}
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
  const counts = IN_PROGRESS_STAGES.map(step => ({
    ...step, count: rows.filter(row => row.stage === step.id).length,
  }));
  const maximum = Math.max(1, ...counts.map(step => step.count));
  return <div className="client-progress-stage-overview" role="group" aria-label="Proyectos por etapa">
    {counts.map(step => <button key={step.id} type="button" aria-pressed={stage === step.id}
      onClick={() => onStage(stage === step.id ? '' : step.id)}>
      <small>{step.code}</small>
      <span className="client-progress-stage-name">{step.label}</span>
      <strong>{step.count}</strong>
      <span className="client-progress-stage-bar" aria-hidden="true">
        <span style={{ width: 100 * step.count / maximum + '%' }} />
      </span>
    </button>)}
  </div>;
}

function health(project: ClientProgressProject, today: string) {
  return developmentHealth({ ...project.delivery, viability: project.viability }, today);
}

const deliveryFacets = (project: ClientProgressProject, company?: ClientProgressCompany) => ({
  [deliveryFields.sspp_estado_del_avance]: project.delivery.advanceStatus ? PROJECT_ADVANCE_LABEL[project.delivery.advanceStatus] : null,
  'Fecha de salida en riesgo': project.delivery.launchRisk == null ? null : project.delivery.launchRisk ? 'Sí' : 'No',
  [deliveryFields.diio_status_puesta_en_marcha_proyecto]: project.viability, 'Onboarding': project.onboarding, 'Traspaso a CS': project.handoff,
  'Adopción': company?.adoption, 'Incidencia crítica': company?.criticalIncident, 'Retención': company?.retention,
});
const facetValues = (project: ClientProgressProject, company?: ClientProgressCompany) =>
  Object.entries(deliveryFacets(project, company)).map(([key, value]) => key + ' · ' + (value ?? 'Sin dato'));

export function ClientProgress({ deliveryScope, pending, view, report, portalId, tabs, role, onRefresh, isRefreshing, refreshFailed }: {
  deliveryScope?: ProjectDeliveryScope; pending?: { id: string; mrr: number }[] | undefined;
  view: 'projects' | 'companies'; report: ClientProgressReport; portalId: string; tabs: ReactNode;
  role: RoleFilter; onRefresh: () => void; isRefreshing: boolean; refreshFailed: boolean;
}) {
  const [search, setSearch] = useState('');
  const id = useId();
  const [caseFilter, setCaseFilter] = useState('');
  const [signal, setSignal] = useState('');
  const [party, setParty] = useState('');
  const [status, setStatus] = useState('');
  const [stage, setStage] = useState('');
  const [onboarder, setOnboarder] = useState('');
  const [pm, setPm] = useState('');
  const [cs, setCs] = useState('');
  const [product, setProduct] = useState('');
  const [channel, setChannel] = useState('');
  const [layout, setLayout] = useState<typeof layouts[number]['id']>(layouts[0].id);
  const pins = useClientProgressPins();
  const [companyLayout, setCompanyLayout] = useState<CompanyLayout>('command');
  const [companyFilter, setCompanyFilter] = useState<CompanyFilter>('all');
  const [companyOwner, setCompanyOwner] = useState('');
  const [companyListSort, setCompanyListSort] = useState<CompanyListSort>('name-asc');
  const [companyHealthSource, setCompanyHealthSource] = useState<CompanyHealthSource>('cs');
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);
  const [metric, setMetric] = useState(0);
  const meetingsQuery = useMeetings();
  const meetings = meetingsQuery.data;
  const active = view === 'projects' ? metric : 0;
  const today = localDay.format(Date.now());
  const { scope, signals, counts, mrr, companies, projects, stageRows, onboarders, pmOptions, csOptions, productOptions, channelOptions, companyOwners } = useMemo(() => {
    const allowed = roleOwnerIds(role);
    const companyById = new Map(report.companies.map(company => [company.id, company]));
    const query = findable(search.trim());
    const scope = report.projects.filter(project => matchesProgressView(project.stage, view) && (!allowed || allowed.has(project.ownerId)) &&
      (!deliveryScope || ((deliveryScope.owner === 'team' || deliveryScope.owner === project.ownerId) &&
        deliveryScope.matchesType(project.delivery))));
    const pms = new Set<string>();
    const csms = new Set<string>();
    const productOptions = new Set<string>();
    const channelOptions = new Set<string>();
    const productsByCompany = new Map<string, Set<string>>();
    for (const project of scope) {
      if (project.pm && project.pm !== 'Asignado · nombre sin resolver') pms.add(project.pm);
      const csm = deliveryScope ? project.delivery.csm : companyById.get(project.companyId ?? '')?.csm;
      if (csm) csms.add(csm);
      for (const option of project.products) productOptions.add(option);
      if (project.companyId) {
        const accountProducts = productsByCompany.get(project.companyId) ?? new Set<string>();
        for (const option of project.products) accountProducts.add(option);
        productsByCompany.set(project.companyId, accountProducts);
        for (const option of companyById.get(project.companyId)?.channels ?? []) channelOptions.add(option);
      }
    }
    const signals = [...new Set(scope.flatMap(project => facetValues(project, companyById.get(project.companyId ?? ''))))].sort(collator.compare);
    const candidates = scope.filter(project => {
      if (!matchesCase(project, caseFilter)) return false;
      if (signal && !facetValues(project, companyById.get(project.companyId ?? '')).includes(signal)) return false;
      if (party && (project.delivery.nextParty ?? UNASSIGNED) !== party) return false;
      if (view === 'projects' && status && health(project, today) !== status) return false;
      const products = view === 'companies' ? [...(productsByCompany.get(project.companyId ?? '') ?? [])] : project.products;
      if (product && (product === UNASSIGNED ? products.length > 0 : !products.includes(product))) return false;
      const channels = companyById.get(project.companyId ?? '')?.channels ?? [];
      if (view === 'companies' && channel && (channel === UNASSIGNED ? channels.length > 0 : !channels.includes(channel))) return false;
      if (onboarder && (project.delivery.onboarder ?? UNASSIGNED) !== onboarder) return false;
      if (pm && (pm === UNASSIGNED ? project.pm !== null : pm !== project.pm)) return false;
      const company = companyById.get(project.companyId ?? '');
      if (view === 'companies' && companyOwner && (companyOwner === UNASSIGNED ? Boolean(company?.ownerId) : company?.ownerId !== companyOwner)) return false;
      const csm = deliveryScope ? project.delivery.csm : company?.csm;
      if (cs && (cs === UNASSIGNED ? csm != null : cs !== csm)) return false;
      return !query || [project.name, project.owner, project.pm, company?.name, company?.owner, csm, project.delivery.onboarder, ...products, ...(view === 'companies' ? channels : [])]
        .some(value => value && findable(value).includes(query));
    });
    const matches = (project: ClientProgressProject, key: number) => {
      if (key === 1) return ['blocked', 'risk'].includes(health(project, today));
      if (key === 4) return deliveryOverdue(project.delivery, today);
      if (key === 2) {
        const last = meetings?.[project.id];
        return last?.state === 'dated' && age(last.at) > 14;
      }
      if (key === 3) return companyById.get(project.companyId ?? '')?.criticalIncident === 'Sí';
      return true;
    };
    const current = view === 'projects' && stage
      ? candidates.filter(project => matchesProjectStage(project.stage, stage)) : candidates;
    const counts = [0,1,2,3,4].map(key => current.filter(p => matches(p,key)).length);
    const mrr = pending ? portfolioMrr(current, pending) : null;
    const stageRows = candidates.filter(p => matches(p,active));
    const rows = current.filter(p => matches(p, active));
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
      .map(company => ({ company, rows: byCompany.get(company.id) ?? [], products: [...(productsByCompany.get(company.id) ?? [])].sort(collator.compare) }));
    return {
      scope, signals, counts, mrr, companies: groups,
      companyOwners: [...new Map(scope.flatMap(project => {
        const company = companyById.get(project.companyId ?? '');
        return company?.ownerId ? [[company.ownerId, company.owner || 'Asignado · nombre sin resolver'] as const] : [];
      })).entries()].sort((a,b) => collator.compare(a[1], b[1])),
      onboarders: [...new Set(scope.flatMap(p => p.delivery.onboarder ? [p.delivery.onboarder] : []))].sort(collator.compare), stageRows, pmOptions: [...pms].sort(collator.compare), csOptions: [...csms].sort(collator.compare),
      productOptions: [...productOptions].sort(collator.compare), channelOptions: [...channelOptions].sort(collator.compare),
      projects: rows.map(project => ({ project, company: companyById.get(project.companyId ?? '') })),
    };
  }, [view, caseFilter, signal, deliveryScope, pending, party, status, report, role, search, stage, pm, onboarder, cs, product, channel, companyOwner, active, meetings, today]);

  const visibleCompanies = companies.filter(group => matchesCompanyFilter(group.company, companyFilter));

  const selected = companies.find(group => group.company.id === selectedCompany);
  const projectPin = (id: string): PinControl => ({
    pinned: pins.pinned(`project:${id}`), toggle: () => pins.toggle(`project:${id}`),
  });
  const companyPin = (id: string): PinControl => ({
    pinned: pins.pinned(`company:${id}`), toggle: () => pins.toggle(`company:${id}`),
  });
  const pinnedProjects = projects.filter(({ project }) => projectPin(project.id).pinned);
  const standardProjects = pinnedProjects.length ? projects.filter(({ project }) => !projectPin(project.id).pinned) : projects;
  const Root = view === 'projects' ? 'section' : 'main';
  const card = ({ project, company }: ProjectRow) => {
    const step = stageById.get(project.stage);
    const last = meetings?.[project.id];
    return <div key={project.id} className="client-progress-card cp-delivery">
      <PinButton pin={projectPin(project.id)} name={project.name} />
      <ProjectDeliveryCard record={project} today={today} meta={<>
        <span className="client-progress-stage">{step?.code} {step?.label}</span>
        {company && company.name !== project.name && <span>{company.name}</span>}
        <HealthSummary project={project} />
        {last?.state === 'dated' && <span title={meetingDate.format(last.at)}>Última reunión · {relative(last.at).toLowerCase()}</span>}
        {last?.state === 'missing' && <span>Sin reunión registrada</span>}
        {project.viability && <small data-signal={tone(project.viability)}>Salida · {project.viability}<DiioSource field={deliveryFields.diio_status_puesta_en_marcha_proyecto} /></small>}
        {company?.criticalIncident === 'Sí' && <small data-signal="critical">Incidencia crítica<DiioSource /></small>}
      </>}>
        <ProjectBody project={project} company={company} portalId={portalId} compact />
      </ProjectDeliveryCard>
    </div>;
  };
  return <Root className={view === 'projects' ? 'pulse-section project-delivery client-progress' : 'pulse-main client-progress cp-customers'}>
    {tabs}
    <header className="client-progress-header">
      <div>
        {view === 'projects' ? <h2 id={ACTIVE_IMPLEMENTATIONS_ID} className="pulse-h2">Proyectos en curso</h2> : <h1 className="pulse-h1">Clientes</h1>}
        <p>{view === 'projects'
          ? <>Etapas 6, 6.1, 6.2 y 7 · {deliveryScope?.ownerName} · Todos los períodos</>
          : 'Negocios ganados en etapa 8 · Servicio iniciado'} · Lectura del {new Date(report.generatedAt).toLocaleString('es-CL', { timeZone: 'America/Coyhaique', dateStyle: 'short', timeStyle: 'short' })}</p>
      </div>
      <button type="button" className="tab" onClick={() => { onRefresh(); void meetingsQuery.refetch(); }} disabled={isRefreshing}>Actualizar</button>
    </header>
    {view === 'projects' && <Transfers portalId={portalId} rows={report.projects.filter(p => {
      const allowed = roleOwnerIds(role);
      return matchesProgressView(p.stage,'companies') && (!allowed || allowed.has(p.ownerId)) &&
        (!deliveryScope || ((deliveryScope.owner === 'team' || deliveryScope.owner === p.ownerId) && deliveryScope.matchesType(p.delivery)));
    })} />}
    {refreshFailed && <p role="status">Falló la última actualización. Se muestran los datos de la lectura anterior.</p>}
    {view === 'projects' && <div className="cp-metrics" role="group" aria-label="Indicadores de proyectos">
      <button type="button" aria-pressed={active === 0} onClick={() => setMetric(0)}><strong>{counts[0]}</strong>Proyectos activos</button>
      <div title="Negocios pendientes de activación del resumen comercial, filtrados por cartera">
        <strong>{mrr === null ? '—' : usd.format(mrr)}</strong>MRR por activar · 6 y 6.2
      </div>
      <button type="button" aria-pressed={active === 4} onClick={() => setMetric(active === 4 ? 0 : 4)}><strong>{counts[4]}</strong>Atrasados</button>
      <button type="button" aria-pressed={active === 1} onClick={() => setMetric(active === 1 ? 0 : 1)}><strong>{counts[1]}</strong>En riesgo</button>
    </div>}
    <div className="client-progress-filters" aria-label="Filtros">
      <label>Buscar<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Negocio, empresa o comercial" /></label>
      {view === 'projects' && <label>Etapa actual<select value={stage} onChange={event => setStage(event.target.value)}>
        <option value="">Todas en curso</option>
        {IN_PROGRESS_STAGES.map(step => <option key={step.id} value={step.id}>{step.code} {step.label}</option>)}
      </select></label>}
      <label>PM del negocio<select value={pm} onChange={event => setPm(event.target.value)}>
        <option value="">Todos los PM</option><option value={UNASSIGNED}>Sin PM asignado</option>
        {pmOptions.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>Onboarder<select value={onboarder} onChange={event => setOnboarder(event.target.value)}>
        <option value="">Todos</option><option value={UNASSIGNED}>Sin asignar</option>
        {onboarders.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>{deliveryScope ? 'CS' : 'CS de la empresa'}<select value={cs} onChange={event => setCs(event.target.value)}>
        <option value="">Todos los CS</option><option value={UNASSIGNED}>Sin CS asignado</option>
        {csOptions.map(name => <option key={name}>{name}</option>)}
      </select></label>
      {view === 'companies' && <>
        <label title="HubSpot · Empresa: hubspot_owner_id">Comercial de la empresa
          <select value={companyOwner} onChange={event => setCompanyOwner(event.target.value)}>
            <option value="">Todos los comerciales</option><option value={UNASSIGNED}>Sin comercial asignado</option>
            {companyOwners.map(([ownerId,name]) => <option key={ownerId} value={ownerId}>{name}</option>)}
          </select>
        </label>
        <label title="HubSpot · Empresa: canales_conectados">Canales de la empresa
          <select value={channel} onChange={event => setChannel(event.target.value)}>
            <option value="">Todos los canales</option>
            <option value={UNASSIGNED}>Sin canales registrados</option>
            {channelOptions.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className="client-progress-product-filter">Productos a contratar
          <select value={product} onChange={event => setProduct(event.target.value)}>
            <option value="">Todos los productos</option>
            <option value={UNASSIGNED}>Sin productos registrados</option>
            {productOptions.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
      </>}
    </div>
    <details className="cp-more">
      <summary>Más filtros · {[caseFilter,signal,view === 'projects' ? product : '',party,status].filter(Boolean).length || (view === 'projects' ? 'Diio, productos y estado' : 'Diio y estado')}</summary>
      <div className="client-progress-filters">
        <CaseFilter deals={scope} value={caseFilter} onChange={setCaseFilter} />
        <label htmlFor={id + '-signal'}><span>Implementación y CS<DiioSource /></span><select id={id + '-signal'} title={signal || undefined} value={signal} onChange={event => setSignal(event.target.value)}>
          <option value="">Todas las señales</option>
          {signal && !signals.includes(signal) && <option value={signal}>{signal} (0)</option>}
          {signals.map(value => <option key={value}>{value}</option>)}
        </select></label>
        {view === 'projects' && <label className="client-progress-product-filter">Productos
          <select value={product} onChange={event => setProduct(event.target.value)}>
            <option value="">Todos los productos</option>
            <option value={UNASSIGNED}>Sin productos registrados</option>
            {productOptions.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>}
        {view === 'projects' && <>
          <label htmlFor={id + '-party'}><span>Depende de<DiioSource field={deliveryFields.sspp_de_quien_depende_el_proximo_avance} /></span><select id={id + '-party'} value={party} onChange={event => setParty(event.target.value)}>
            <option value="">Todos</option><option value={UNASSIGNED}>Sin responsable</option>
            {[...PROJECT_NEXT_PARTIES.values()].map(name => <option key={name}>{name}</option>)}
          </select></label>
          <label>Estado<select value={status} onChange={event => setStatus(event.target.value)}>
            <option value="">Todos</option>
            {PROJECT_HEALTH_GROUPS.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
          </select></label>
        </>}
      </div>
    </details>
    {(caseFilter || signal || search || status || party || stage || pm || onboarder || cs || product || (view === 'companies' && (channel || companyOwner || companyFilter !== 'all')) || active !== 0) && <div className="cp-clear">
      <button type="button" onClick={() => { setCaseFilter(''); setSignal(''); setSearch(''); setParty(''); setStatus(''); setStage(''); setPm(''); setOnboarder(''); setCs(''); setProduct(''); setChannel(''); setCompanyOwner(''); setCompanyFilter('all'); setMetric(0); }}>
        Limpiar filtros ({[caseFilter,signal,search,stage,pm,onboarder,cs,product,view === 'companies' ? channel : '',view === 'companies' ? companyOwner : '',view === 'companies' && companyFilter !== 'all' ? companyFilter : '',party,status,active].filter(Boolean).length}) ×
      </button></div>}
    {view === 'projects' ? <>
      <div className="cp-signals" role="group" aria-label="Alertas">
        {['Última reunión hace más de 14 días','Empresa con incidencia crítica'].map((label,index) => {
          const key = index + 2;
          return <Fragment key={label}><button className="tab" type="button" aria-pressed={active === key} disabled={key === 2 && !meetings}
            onClick={() => setMetric(active === key ? 0 : key)}>
            {label} · {key === 2 && !meetings ? '—' : counts[key]}
          </button>{key === 3 && <DiioSource />}</Fragment>;
        })}
      </div>
      {active === 1 && <p className="client-progress-feedback">Incluye bloqueos, atrasos y riesgos de salida reportados por SSPP o Diio.</p>}
      {active === 4 && <p className="client-progress-feedback">Proyectos en desarrollo con entrega estimada vencida y sin inicio efectivo.</p>}
      {active === 2 && <p className="client-progress-feedback">Solo reuniones realizadas con fecha confirmada en HubSpot.</p>}
      {meetingsQuery.isError && layout !== 'meetings' && <p role="status">Falló la actualización de reuniones. Usa Actualizar para reintentar.</p>}
      <div className="client-progress-layout" role="group" aria-label="Vista de proyectos">
        {layouts.map(item => <button key={item.id} type="button" className="tab" aria-pressed={layout === item.id}
          onClick={() => setLayout(item.id)}>{item.label}</button>)}
      </div>
      {layout === 'stages' && <StageOverview rows={stageRows} stage={stage} onStage={setStage} />}
      <p aria-live="polite">{projects.length} {projects.length === 1 ? 'proyecto' : 'proyectos'}</p>
      {pinnedProjects.length > 0 && <section className="client-progress-pinned" aria-label="Proyectos fijados">
        <h2><Pin aria-hidden="true" />Fijados <small>{pinnedProjects.length}</small></h2>
        {pinnedProjects.map(card)}
      </section>}
      {layout === 'meetings' && standardProjects.length > 0 &&
        <MeetingChronology rows={standardProjects} portalId={portalId} pinFor={projectPin} />}
      {layout === 'matrix' && <>
        <ClientProgressMatrix companies={companies} onCompany={setSelectedCompany} />
        {selected && <CompanyCard key={selected.company.id} {...selected} portalId={portalId} pin={companyPin(selected.company.id)} expanded />}
      </>}
      {layout === 'timeline' && standardProjects.map(({ project, company }) =>
        <Project key={project.id} project={project} company={company} portalId={portalId} pin={projectPin(project.id)} />)}
      {layout === 'stages' && PROJECT_HEALTH_GROUPS.map(group => {
        const members = standardProjects.filter(row => health(row.project, today) === group.id)
          .sort((a,b) => (a.project.targetDelivery ?? '9999').localeCompare(b.project.targetDelivery ?? '9999'));
        return members.length > 0 && <div className="project-delivery-group" data-tone={group.tone} key={group.id}>
          <h3 className="pulse-h3"><span aria-hidden="true" />{group.label} <small>{members.length}</small></h3>
          {members.map(card)}
        </div>;
      })}
      {layout === 'table' && standardProjects.length > 0 && <ProjectTable rows={standardProjects} portalId={portalId} pinFor={projectPin} />}
      {!projects.length && <p className="empty-state">No hay proyectos para estos filtros.</p>}
    </> : <>
      <ClientCommandCenter groups={companies} filter={companyFilter} onFilter={setCompanyFilter} asOf={report.generatedAt} />
      <div className="cp-company-toolbar">
        <p aria-live="polite"><strong>{visibleCompanies.length}</strong> de {companies.length} empresas en servicio</p>
        <div className="cp-company-views" role="group" aria-label="Vista de clientes">
          {companyLayouts.map(({ id, label, Icon }) => <button type="button" key={id} aria-pressed={companyLayout === id} onClick={() => setCompanyLayout(id)}>
            <Icon aria-hidden="true" />{label}
          </button>)}
        </div>
        {companyLayout === 'list' && <label className="cp-health-select cp-list-sort" title="Las empresas fijadas permanecen arriba">Ordenar por
          <select value={companyListSort} onChange={event => setCompanyListSort(event.target.value as CompanyListSort)}>
            {companyListSortOptions.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>}
        {companyLayout === 'board' && <label className="cp-health-select">Agrupar por
          <select value={companyHealthSource} onChange={event => setCompanyHealthSource(event.target.value as CompanyHealthSource)}>
            {healthSources.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>}
      </div>
      {companyLayout === 'command' ? <ClientPriorityTable groups={companies} filter={companyFilter} onReset={() => setCompanyFilter('all')} isPinned={id => companyPin(id).pinned} renderDetail={group => {
        const full = companies.find(item => item.company.id === group.company.id)!;
        return <Popover modal><PopoverTrigger asChild><button type="button" className="cc-open" aria-label={'Ver detalle de ' + group.company.name}>Ver detalle</button></PopoverTrigger>
          <PopoverContent className="cp-company-popup client-progress" aria-label={'Detalle de ' + group.company.name}>
            <div className="cp-company-popup-toolbar"><strong>Detalle de cuenta</strong><PopoverClose asChild><button type="button" aria-label="Cerrar detalle"><X aria-hidden="true" /></button></PopoverClose></div>
            <CompanyCard {...full} portalId={portalId} pin={companyPin(group.company.id)} expanded />
          </PopoverContent></Popover>;
      }} /> : <CompanyPortfolio companies={visibleCompanies} portalId={portalId} pinFor={companyPin} layout={companyLayout} source={companyHealthSource} listSort={companyListSort} />}
      {!companies.length && <p className="empty-state">No hay clientes en servicio para estos filtros.</p>}
    </>}
  </Root>;
}
