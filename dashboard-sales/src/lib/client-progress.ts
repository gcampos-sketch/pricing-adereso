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

export const SERVICE_STARTED = CLIENT_PROGRESS_STAGES[5].id;

export function matchesProjectStage(current: ClientProgressStage, selection: string) {
  return selection ? current === selection : current !== SERVICE_STARTED;
}

export function portfolioMrr(rows: readonly { id: string; stage: ClientProgressStage }[], pending: readonly { id: string; mrr: number }[]) {
  const active = new Set(rows.filter(row => row.stage !== SERVICE_STARTED).map(row => row.id));
  return pending.reduce((sum, deal) => sum + (active.delete(deal.id) ? deal.mrr : 0), 0);
}

export type ClientProgressProject = {
  useCases?: string | null;
  diio?: import('./diio-use-cases').DiioSummary;
  kpi?: Record<string, string | null>;
  projectStatus?: string | null;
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
  adoption?: string | null;
  retention?: string | null;
  riskReason?: string | null;
  riskPlan?: string | null;
  id: string;
  name: string;
  csm: string | null;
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
