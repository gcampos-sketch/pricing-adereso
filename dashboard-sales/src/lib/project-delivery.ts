import { DEAL_WARNING_STAGE, MARCHA_BLANCA_STAGE, PROJECT_DEVELOPMENT_STAGE } from './commercial-outcomes';
import { compactOnboardingBillingLabel, expectedStartStatus, type DealCardBilling, type DealPortalNotes, type DealPortalStatus } from './onboarding-deals';

export const PROJECT_WIDGET_STAGES = [PROJECT_DEVELOPMENT_STAGE, MARCHA_BLANCA_STAGE] as const;
export const PROJECT_DELIVERY_STAGES = [DEAL_WARNING_STAGE, ...PROJECT_WIDGET_STAGES] as const;
export const PROJECT_DELIVERY_LABEL = {
  [DEAL_WARNING_STAGE]: '6.1 · Deal Warning',
  [PROJECT_DEVELOPMENT_STAGE]: '6.2 · Proyecto en desarrollo',
  [MARCHA_BLANCA_STAGE]: '7 · Marcha blanca',
} as const;
export type ProjectDeliveryStage = typeof PROJECT_DELIVERY_STAGES[number];

export const PROJECT_NEXT_PARTIES = new Map([
  ['cliente', 'Cliente'],
  ['adereso', 'Adereso'],
  ['ambos', 'Ambos'],
  ['tercero', 'Tercero'],
  ['por_definir', 'Por definir'],
]);

export const PROJECT_TIMELINE_STEPS = [
  { stage: DEAL_WARNING_STAGE, code: '6.1', label: 'Deal Warning', entry: 'warningEntry' },
  { stage: PROJECT_DEVELOPMENT_STAGE, code: '6.2', label: 'Proyecto en desarrollo', entry: 'developmentEntry' },
  { stage: MARCHA_BLANCA_STAGE, code: '7', label: 'Marcha blanca', entry: 'rolloutEntry' },
] as const satisfies readonly { stage: ProjectDeliveryStage; code: string; label: string; entry: string }[];

export const PROJECT_ADVANCE_LABEL = {
  en_desarrollo: 'En desarrollo',
  en_validacion: 'En validación',
  bloqueado: 'Bloqueado',
  listo_para_el_siguiente_hito: 'Listo para el siguiente hito',
} as const;

export type ProjectAdvance = keyof typeof PROJECT_ADVANCE_LABEL;

export const PROJECT_VIABILITY_FIELD = 'diio_status_puesta_en_marcha_proyecto';
export const PROJECT_VIABILITY_REASON_FIELD = 'diio_motivo_status_puesta_en_marcha';

export function projectViabilityTone(value: string | null) {
  if (value === 'Bloqueada') return 'critical';
  if (value === 'En riesgo' || value === 'Replanificación requerida') return 'warning';
  return value === 'Viable On track' ? 'ok' : 'neutral';
}

export type ProjectDeliveryRow = {
  id: string;
  name: string;
  url: string;
  ownerId: string;
  owner: string | null;
  segment: string;
  stage: ProjectDeliveryStage;
  warningEntry: string | null;
  developmentEntry: string | null;
  rolloutEntry: string | null;
  kickoff: string | null;
  targetDelivery: string | null;
  recordedDelivery: string | null;
  serviceStart: string | null;
  pm: string | null;
  csm: string | null;
  csmSource: 'company' | 'deal' | null;
  onboarder: string | null;
  products: string[];
  setupBillingStatus: string | null;
  mrrBillingStatus: string | null;
  portalStep: string | null;
  onboardingStep: string | null;
  advanceStatus: ProjectAdvance | null;
  advanceAndMilestone: string | null;
  launchRisk: boolean | null;
  blocker: string | null;
  nextParty: string | null;
  aderesoPending: string | null;
  customerPending: string | null;
};

export type PortfolioRow = Omit<ProjectDeliveryRow, 'stage'> & { stage: import('./client-progress').ClientProgressStage };

export type ProjectDeliveryReport = { readAt: string; rows: ProjectDeliveryRow[] };

const billingTones = new Map([
  ['Pago recibido', 'paid'],
  ['Pagado anticipado', 'paid'],
  ['Pago parcial recibido', 'pending'],
  ['No comenzado', 'pending'],
  ['Nota de venta enviada', 'sent'],
  ['Nota de venta parcial', 'sent'],
  ['Factura enviada', 'sent'],
  ['Factura parcial enviada', 'sent'],
  ['Facturado anticipado', 'sent'],
  ['Folio registrado', 'sent'],
]);

export function projectBillingChip(status: string | null) {
  const label = status ? compactOnboardingBillingLabel(status) : 'Sin registro';
  return { label, tone: billingTones.get(label) ?? 'neutral' };
}

export function projectStageEntry(project: PortfolioRow, step: typeof PROJECT_TIMELINE_STEPS[number], today: string) {
  const day = project[step.entry];
  return day && day <= today ? day : null;
}

export const PROJECT_HEALTH_GROUPS = [
  { id: 'blocked', label: 'Bloqueados', tone: 'bad' },
  { id: 'risk', label: 'En riesgo', tone: 'warn' },
  { id: 'clear', label: 'Sin riesgo reportado', tone: 'ok' },
  { id: 'unreviewed', label: 'Sin evaluación', tone: 'neutral' },
] as const;

export type ProjectHealth = typeof PROJECT_HEALTH_GROUPS[number]['id'];

export function deliveryOverdue(project: Pick<PortfolioRow, 'stage' | 'targetDelivery' | 'serviceStart'>, today: string) {
  // CRM SSPP precarga entrega_a_cliente al fijar el kickoff. Solo el registro de arranque o el paso a Marcha Blanca
  // aporta una señal adicional a la fecha objetivo cuando la implementación todavía requiere revisión.
  return project.stage === PROJECT_DEVELOPMENT_STAGE && expectedStartStatus(project.targetDelivery, today) === 'overdue' &&
    (!project.serviceStart || project.serviceStart > today);
}

export function projectHealth(project: PortfolioRow, today: string): ProjectHealth {
  if (project.advanceStatus === 'bloqueado') return 'blocked';
  if (project.launchRisk === true || deliveryOverdue(project, today)) return 'risk';
  return project.launchRisk === false ? 'clear' : 'unreviewed';
}

export type DevelopmentDealSignals = Pick<PortfolioRow,
  'stage' | 'targetDelivery' | 'serviceStart' | 'advanceStatus' | 'advanceAndMilestone' | 'launchRisk' | 'blocker' | 'nextParty'
> & {
  viability: string | null;
  viabilityReason: string | null;
  projectStatus: string | null;
  warningReasons: string[];
  delayReason: string | null;
  billing?: DealCardBilling;
  portal?: DealPortalStatus;
};

export type DevelopmentDealActivity = {
  contact: import('./warning-deals').DealContactSummary;
  portalNotes: DealPortalNotes;
};

type ProjectSignals = Pick<DevelopmentDealSignals, 'stage' | 'advanceStatus' | 'launchRisk' | 'viability' |
  'blocker' | 'targetDelivery' | 'serviceStart'>;

export function developmentHealth(signals: ProjectSignals | null | undefined, today: string): ProjectHealth {
  if (!signals) return 'unreviewed';
  const viability = projectViabilityTone(signals.viability);
  if (signals.advanceStatus === 'bloqueado' || viability === 'critical') return 'blocked';
  if (signals.launchRisk === true || viability === 'warning' || deliveryOverdue(signals, today)) return 'risk';
  // A legacy reason alone is not evidence of a current warning.
  if (signals.blocker) return 'unreviewed';
  return signals.launchRisk === false || viability === 'ok' ? 'clear' : 'unreviewed';
}

export function groupProjectDelivery(projects: readonly ProjectDeliveryRow[], today: string) {
  const groups: Record<ProjectHealth, ProjectDeliveryRow[]> = { blocked: [], risk: [], clear: [], unreviewed: [] };
  for (const project of projects) groups[projectHealth(project, today)].push(project);
  for (const group of Object.values(groups)) {
    group.sort((a, b) => (a.targetDelivery ?? '9999').localeCompare(b.targetDelivery ?? '9999') || a.name.localeCompare(b.name, 'es'));
  }
  return groups;
}
