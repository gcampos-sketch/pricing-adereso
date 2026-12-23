import { SERVICE_STARTED_STAGE, WON_STAGES } from './commercial-outcomes';
import { pipelineLocalDay } from './pipeline-cohorts';

export const CLIENT_PROGRESS_STAGES = [
  { id: '174677684', label: 'Propuesta firmada', code: '6' },
  { id: '1278792585', label: 'Deal Warning', code: '6.1' },
  { id: '1086544542', label: 'Proyecto en Desarrollo', code: '6.2' },
  { id: '213244763', label: 'Piloto', code: '6.3' },
  { id: '171385868', label: 'Marcha Blanca', code: '7' },
  { id: '173990327', label: 'Servicio iniciado', code: '8' },
] as const;

export type ClientProgressStage = typeof CLIENT_PROGRESS_STAGES[number]['id'];
export const CLIENT_PROGRESS_STAGE_IDS = CLIENT_PROGRESS_STAGES.map(stage => stage.id) as
  [ClientProgressStage, ...ClientProgressStage[]];
export const stageEntryProperty = (stage: ClientProgressStage) => 'hs_v2_date_entered_' + stage;

export const SERVICE_STARTED = SERVICE_STARTED_STAGE;
export const IN_PROGRESS_STAGES = CLIENT_PROGRESS_STAGES.filter(step =>
  ['6', '6.1', '6.2', '7'].includes(step.code));

export function matchesProgressView(current: ClientProgressStage, view: 'projects' | 'companies') {
  return view === 'companies'
    ? current === SERVICE_STARTED && WON_STAGES.has(current)
    : IN_PROGRESS_STAGES.some(step => step.id === current);
}

export function matchesProjectStage(current: ClientProgressStage, selection: string) {
  return matchesProgressView(current, 'projects') && (!selection || current === selection);
}

export function portfolioMrr(rows: readonly { id: string; stage: ClientProgressStage }[], pending: readonly { id: string; mrr: number }[]) {
  const active = new Set(rows.filter(row => matchesProgressView(row.stage, 'projects')).map(row => row.id));
  return pending.reduce((sum, deal) => sum + (active.delete(deal.id) ? deal.mrr : 0), 0);
}

export const implementationKeys = [
  'adobo_salud_implementacion', 'adobo_nivel_de_riesgo_implementacion',
  'adobo_motivo_salud_implementacion', 'adobo_tendencia_salud_implementacion',
  'adobo_motivo_cambio_salud_implementacion',
  'adobo_salud_implementacion_basada_en_diio', 'motivo_del_score_de_implementacion',
  'ultima_actualizacion_de_salud', 'adobo_tendencia_salud_implementacion_diio',
  'adobo_motivo_cambio_salud_implementacion_diio', 'score_de_salud_de_implementacion',
] as const;
export type ImplementationHealth = Partial<Record<typeof implementationKeys[number], string>>;

export function implementationHealth(read: (key: string) => string | null | undefined) {
  const values: ImplementationHealth = {};
  for (const key of implementationKeys) {
    const raw = read(key)?.trim();
    if (!raw) continue;
    if (key === 'adobo_salud_implementacion' || key === 'adobo_salud_implementacion_basada_en_diio'
      || key === 'score_de_salud_de_implementacion') {
      if (!Number.isFinite(Number(raw)) || Number(raw) < 0 || Number(raw) > 100) continue;
    }
    values[key] = raw;
  }
  return values;
}

const reconstructionStatuses = ['Con seguimiento', 'En preparación', 'Entrega posterior a la fecha prevista', 'Sin desarrollo'] as const;
export type ServiceStartReconstruction = {
  day: string;
  status: typeof reconstructionStatuses[number];
  reason: string;
  recordedAt: string;
  source: 'motivo_del_score_de_implementacion';
};

/** Later qualitative evidence is separate from the values recorded at service start. */
export function serviceStartReconstruction(
  versions: readonly { value?: string | null; timestamp: string }[] | undefined,
  startedAt: string,
  readAt = Date.now(),
): ServiceStartReconstruction | null {
  const started = Date.parse(startedAt);
  if (!Number.isFinite(readAt) || !Number.isFinite(started) || started > readAt || !versions?.length
    || versions.some(v => !Number.isFinite(Date.parse(v.timestamp)) || Date.parse(v.timestamp) > readAt)) return null;
  const latestAt = Math.max(...versions.map(v => Date.parse(v.timestamp)));
  if (latestAt <= started) return null;
  const latest = new Set(versions.filter(v => Date.parse(v.timestamp) === latestAt)
    .map(v => typeof v.value === 'string' ? v.value.trim() : ''));
  if (latest.size !== 1) return null;
  const note = [...latest][0] ?? '';
  const match = note.match(/^Inicio de servicio\s*·\s*(\d{1,2})\s+([a-z.]+)\s+(\d{4})\s*·\s*([^·\r\n]+)\s*·\s*(.+)\s+Reconstrucción cualitativa\.$/is);
  if (!match) return null;
  const [, dayText, monthText, yearText, statusText, detail] = match;
  if (!dayText || !monthText || !yearText || !statusText || !detail) return null;
  const months: Record<string, number> = { ene:1, feb:2, mar:3, abr:4, may:5, jun:6, jul:7, ago:8, sep:9, sept:9, oct:10, nov:11, dic:12 };
  const month = months[monthText.toLowerCase().replace(/\.$/, '')];
  const status = reconstructionStatuses.find(value => value.toLowerCase() === statusText.trim().toLowerCase());
  if (!month || !status) return null;
  const day = `${yearText}-${String(month).padStart(2, '0')}-${dayText.padStart(2, '0')}`;
  if (new Date(Date.UTC(Number(yearText), month - 1, Number(dayText))).toISOString().slice(0, 10) !== day
    || day !== pipelineLocalDay(startedAt)) return null;
  return { day, status, reason: detail.trim(), recordedAt: new Date(latestAt).toISOString(), source: 'motivo_del_score_de_implementacion' };
}

export type ClientProgressProject = {
  implementation?: ImplementationHealth;
  opportunity?: {label:string; value:string}[];
  useCases?: string | null;
  diio?: import('./diio-use-cases').DiioSummary;
  kpi?: Record<string, string | null>;
  projectStatus?: string | null;
  startHealth?: string | null;
  startHandoff?: string | null;
  startDay?: string | null;
  startReconstruction?: ServiceStartReconstruction | null;
  handoff?: string | null;
  delivery: import('./project-delivery').PortfolioRow;
  id: string;
  name: string;
  stage: ClientProgressStage;
  entries: Partial<Record<ClientProgressStage, string>>;
  companyId: string | null;
  companyAssociation: 'linked' | 'missing' | 'ambiguous';
  ownerId: string;
  owner: string | null;
  pm: string | null;
  products: string[];
  channels: string[];
  botPlan: string | null;
  kickoff: string | null;
  targetDelivery: string | null;
  viability: string | null;
  viabilityReason: string | null;
  onboarding: string | null;
  onboardingSummary: string | null;
};

export type ClientProgressCompany = {
  ownerId?: string | null;
  owner?: string | null;
  riskHistory?: { at: string; value: string }[] | null;
  /** Native company selector; missing/legacy editions remain unknown. */
  diioSentiment?: string | null;
  diioHealthReason?: string | null;
  diioHealthChange?: string | null;
  channels?: string[];
  opportunity?: {label:string; value:string}[];
  adoption?: string | null;
  retention?: string | null;
  riskReason?: string | null;
  riskPlan?: string | null;
  id: string;
  name: string;
  csm: string | null;
  adobo?: {label:string; value:string}[];
  health: string | null;
  employees: number | null;
  mrrUsd: number | null;
  criticalIncident: string | null;
  lastCriticalIncidentReason: string | null;
};

export type ClientProgressReport = {
  generatedAt: string;
  projects: ClientProgressProject[];
  companies: ClientProgressCompany[];
};

export function selectProjectCompany(links: { id: string; primary: boolean }[]) {
  const ids = [...new Set(links.map(link => link.id))];
  if (!ids.length) return { companyId: null, companyAssociation: 'missing' } as const;
  const primary = [...new Set(links.filter(link => link.primary).map(link => link.id))];
  const id = primary.length === 1 ? primary[0] : ids.length === 1 ? ids[0] : null;
  return id ? { companyId: id, companyAssociation: 'linked' } as const
    : { companyId: null, companyAssociation: 'ambiguous' } as const;
}
