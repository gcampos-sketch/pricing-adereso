import { z } from 'zod';
import { PULSE_FOCUS_PAGES } from './report-navigation';

export const assistantDestinations = {
  comercial: 'Vista general',
  pipeline: PULSE_FOCUS_PAGES.find(page => page.id === 'pipeline')!.title,
  forecast: PULSE_FOCUS_PAGES.find(page => page.id === 'forecast')!.title,
  conversion: PULSE_FOCUS_PAGES.find(page => page.id === 'conversion')!.title,
  proyectos: 'Proyectos en implementación',
} as const;
export type AssistantDestination = keyof typeof assistantDestinations;

export const assistantDealTypes = {
  all: 'Todos los tipos',
  inbound: 'Inbound',
  outbound: 'Outbound',
  upsell: 'Upsell',
  crossSell: 'Cross sell',
} as const;

export const assistantScopeSchema = z.object({
  year: z.string().regex(/^20\d{2}$/),
  quarter: z.enum(['all', '1', '2', '3', '4']),
  role: z.enum(['all', 'AE', 'KAM']),
  owner: z.string().regex(/^(team|\d{1,20})$/),
  dealType: z.enum(['all', 'inbound', 'outbound', 'upsell', 'crossSell']),
  dateBasis: z.enum(['close', 'stage6']),
});

export const assistantQuestionSchema = z.object({
  question: z.string().trim().min(1).max(800),
  history: z.array(z.object({
    question: z.string().min(1).max(800),
    answer: z.string().min(1).max(1600),
  })).max(3),
  scope: assistantScopeSchema,
});

export type AssistantScope = z.infer<typeof assistantScopeSchema>;
export type AssistantQuestion = z.infer<typeof assistantQuestionSchema>;
export const assistantMetrics = ['won_mrr', 'closed_deals', 'open_pipeline'] as const;
export type AssistantMetric = typeof assistantMetrics[number];

export type AssistantChart = {
  title: string;
  scope: string;
  generatedAt: string;
  unit: 'USD' | 'count';
  series: { key: 'value' | 'other'; label: string }[];
  points: { label: string; value: number; other?: number }[];
};

export type AssistantResult =
  | { answer: string; chart?: AssistantChart; source?: Pick<AssistantChart, 'scope' | 'generatedAt'>; destination?: AssistantDestination }
  | { error: 'unavailable' | 'busy' | 'failed' };

export function assistantPeriod(scope: AssistantScope) {
  return scope.quarter === 'all' ? `Año ${scope.year}` : `Q${scope.quarter} ${scope.year}`;
}

export function assistantFilters(scope: AssistantScope, ownerName?: string) {
  const items = [ownerName ?? (scope.owner === 'team' ? 'Equipo' : 'Comercial seleccionado')];
  if (scope.role !== 'all') items.push(scope.role);
  if (scope.dealType !== 'all') items.push(assistantDealTypes[scope.dealType]);
  return items.join(' · ');
}
