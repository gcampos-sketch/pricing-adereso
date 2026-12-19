import { SERVICE_STARTED_STAGE, WON_STAGES } from './commercial-outcomes';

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

export type ClientProgressProject = {
  opportunity?: {label:string; value:string}[];
  useCases?: string | null;
  diio?: import('./diio-use-cases').DiioSummary;
  kpi?: Record<string, string | null>;
  projectStatus?: string | null;
  startHealth?: string | null;
  startHandoff?: string | null;
  startDay?: string | null;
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
