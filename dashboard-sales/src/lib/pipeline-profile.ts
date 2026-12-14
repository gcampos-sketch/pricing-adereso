import { ICP_FIT_LABELS, icpScoreValue } from './loss-prior-score';
import { axisLabel, caseCombination, NO_CASE } from './diio-use-cases';
import { LOST_STAGES, WON_STAGES } from './commercial-outcomes';
import { uniqueMeetingEvents, type MeetingEvent } from './meeting-metrics';
import { creationPeriod, nativeTime, type FlowColumn } from './pipeline-analysis';
import { pipelineLocalDay } from './pipeline-cohorts';
import type { ProfilePricing } from './pipeline-profile-pricing';

export type PipelineProduct = { key: string; label: string };
export type PipelineProfileDeal = {
  id: string;
  name: string;
  url: string;
  owner: string;
  segment: string;
  type: string;
  typeLabel: string;
  diio?: import('./diio-use-cases').DiioSummary;
  useCases?: string | null;
  industry: string;
  size: string;
  icpFit?: string | null;
  icpScore?: string | null;
  products: PipelineProduct[];
  pricing: ProfilePricing;
  stage: string;
  stageLabel: string;
  enteredAt: string | null;
};
export type PipelineProfileReport = { readAt: string; deals: PipelineProfileDeal[] };
export type ProfileCohort = 'meetings' | 'entered';

export const missingIndustry = 'Sin industria registrada';
export const missingSize = 'Sin tamaño registrado';
export const missingProduct = 'Sin producto registrado';

export function pipelineProducts(raw: string | null | undefined, labels: ReadonlyMap<string, string>): PipelineProduct[] {
  return [...new Set((raw ?? '').split(';').map(value => value.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'es'))
    .map(key => ({ key, label: labels.get(key) ?? key }));
}

export function pipelineEntry(dates: (string | null | undefined)[], now: number) {
  const valid = dates.map(nativeTime).filter(timestamp => Number.isFinite(timestamp) && timestamp <= now);
  return valid.length ? new Date(Math.min(...valid)).toISOString() : null;
}

export function profileStatus(stage: string) {
  if (!stage) return 'Sin etapa registrada';
  if (stage === '178228041') return 'Churn';
  if (LOST_STAGES.has(stage)) return 'Perdido';
  if (WON_STAGES.has(stage)) return 'Ganado';
  return 'Abierto';
}

export function scopePipelineProfile(
  deals: PipelineProfileDeal[],
  events: MeetingEvent[],
  periods: string[],
  now: number,
  basis: ProfileCohort,
) {
  const selected = new Set(periods);
  const byId = new Map(deals.map(deal => [deal.id, deal]));
  const today = pipelineLocalDay(new Date(now).toISOString());
  const meetingsByDeal = new Map<string, MeetingEvent[]>();
  const meetings = uniqueMeetingEvents(events).filter(event => {
    // The source gives the local business day. Do not infer meetings from E1.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(event.date) || event.date > today) return false;
    const timestamp = Date.parse(`${event.date}T00:00:00Z`);
    if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== event.date) return false;
    if (event.startedAt && nativeTime(event.startedAt) > now) return false;
    const quarter = Math.ceil(Number(event.date.slice(5, 7)) / 3);
    if (!selected.has(`${event.date.slice(0, 4)}-Q${quarter}`)) return false;
    const linked = event.dealIds.filter(id => byId.has(id));
    for (const id of linked) {
      const group = meetingsByDeal.get(id) ?? [];
      group.push(event);
      meetingsByDeal.set(id, group);
    }
    return linked.length > 0;
  });
  const scoped = [...byId.values()].filter(deal =>
    basis === 'meetings' ? meetingsByDeal.has(deal.id) : selected.has(creationPeriod(deal.enteredAt, now) ?? ''),
  );
  return { deals: scoped, meetings, meetingsByDeal };
}

export const productCombination = (deal: PipelineProfileDeal) =>
  deal.products.map(product => product.label).join(' + ') || missingProduct;

export function profileBusinessType(deal: Pick<PipelineProfileDeal, 'type'>) {
  if (deal.type === 'newbusiness') return 'opportunity';
  if (deal.type === 'Upsell (mas de los mismo)' || deal.type.toLowerCase() === 'upsell') return 'upsell';
  return 'other';
}

export function profileIcpFit(deal: PipelineProfileDeal) {
  const fit = deal.icpFit?.trim();
  return fit && Object.hasOwn(ICP_FIT_LABELS, fit) ? ICP_FIT_LABELS[fit]! : 'Sin dato';
}

function profileIcpRange(deal: PipelineProfileDeal) {
  const score = icpScoreValue(deal.icpScore);
  if (score === null) return 'Sin dato';
  const start = Math.floor(score / 20) * 20;
  return start >= 80 ? '80–100' : `${start}–<${start + 20}`;
}

export const profileIntermediateChoices = [
  ['industry', 'Industria'],
  ['cases', 'Casos de uso'],
  ['channels', 'Canales'],
  ['volume', 'Conversaciones base'],
  ['spiced', 'Campos SPICED'],
  ['kpi', 'Medición del KPI'],
  ['size', 'Tamaño de empresa'],
  ['icpFit', 'ICP Fit Adobo'],
  ['icpScore', 'ICP Score Adobo'],
  ['status', 'Estado actual'],
  ['mrr', 'Rango de MRR'],
] as const;
export type ProfileIntermediate = typeof profileIntermediateChoices[number][0];
export const defaultProfileIntermediates: readonly ProfileIntermediate[] = ['industry', 'size', 'status'];
export const profileIntermediateKeys = profileIntermediateChoices.map(([key]) => key);
export const profileIntermediateTitles = Object.fromEntries(profileIntermediateChoices) as Record<ProfileIntermediate, string>;
export type ProfileFlowColumn = FlowColumn<PipelineProfileDeal> & { key: ProfileIntermediate | 'type' | 'products' };

export function profileFlowColumns(
  selected: readonly ProfileIntermediate[],
  mrrByDeal: ReadonlyMap<string, { key: string; label: string }>,
): ProfileFlowColumn[] {
  const intermediate: Record<ProfileIntermediate, Omit<FlowColumn<PipelineProfileDeal>, 'title'>> = {
    channels: { value: deal => axisLabel(deal, 'channels'), limit: 7, keep: ['Sin dato'], otherLabel: 'Otros canales' },
    volume: { value: deal => axisLabel(deal, 'volume') },
    spiced: { value: deal => axisLabel(deal, 'spiced') },
    kpi: { value: deal => axisLabel(deal, 'kpi') },
    cases: { value: caseCombination, limit: 8, keep: [NO_CASE], otherLabel: 'Otras combinaciones' },
    industry: { value: deal => deal.industry, limit: 7, keep: [missingIndustry], otherLabel: 'Otras industrias' },
    icpFit: { value: profileIcpFit, limit: 5 },
    icpScore: { value: profileIcpRange, limit: 6 },
    size: { value: deal => deal.size, limit: 7, keep: [missingSize], otherLabel: 'Otros tamaños' },
    status: { value: deal => profileStatus(deal.stage) },
    mrr: {
      value: deal => mrrByDeal.get(deal.id)?.key ?? 'unknown',
      label: deal => mrrByDeal.get(deal.id)?.label ?? 'Sin MRR registrado',
      limit: 8, keep: ['unknown', 'no-currency'], otherLabel: 'Otros rangos',
    },
  };
  return [
    { key: 'type', title: 'Tipo de negocio', value: deal => deal.type, label: deal => deal.typeLabel },
    ...selected.map(key => ({ key, title: profileIntermediateTitles[key], ...intermediate[key] })),
    {
      key: 'products', title: 'Productos a contratar',
      value: deal => deal.products.length ? JSON.stringify(deal.products.map(product => product.key)) : '',
      label: productCombination,
      limit: 8, keep: [''], otherLabel: 'Otras combinaciones',
    },
  ];
}

export function pipelineProductRanking(deals: PipelineProfileDeal[]) {
  const products = new Map<string, { product: PipelineProduct; deals: PipelineProfileDeal[] }>();
  for (const deal of deals) {
    for (const product of deal.products) {
      const bucket = products.get(product.key) ?? { product, deals: [] };
      bucket.deals.push(deal);
      products.set(product.key, bucket);
    }
  }
  return [...products.values()].sort((a, b) =>
    b.deals.length - a.deals.length || a.product.label.localeCompare(b.product.label, 'es'),
  );
}
