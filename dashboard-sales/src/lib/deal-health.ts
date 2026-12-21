import { implementationHealth, implementationKeys, type ImplementationHealth } from './client-progress';

export const opportunityHealthKeys = [
  'diio__salud_de_la_oportunidad', 'diio__riesgos_de_la_oportunidad',
  'diio__probabilidad_de_cierre', 'diio__forecast_de_la_oportunidad',
  'diio__fecha_estimada_de_cierre', 'diio__pendientes_de_la_oportunidad',
  'diio__resumen_de_la_oportunidad',
] as const;
export const dealHealthProperties = [...opportunityHealthKeys, ...implementationKeys];
export type OpportunityHealth = Partial<Record<typeof opportunityHealthKeys[number], string>>;
export type DealHealth = { opportunity: OpportunityHealth; implementation: ImplementationHealth };

export function readDealHealth(read: (key: string) => string | null | undefined): DealHealth {
  const opportunity: OpportunityHealth = {};
  for (const key of opportunityHealthKeys) {
    const value = read(key)?.trim();
    if (value) opportunity[key] = value;
  }
  return { opportunity, implementation: implementationHealth(read) };
}
export const implementationStage = (id: string) => ['174677684', '1278792585', '1086544542'].includes(id);
export type HealthTone = 'ok' | 'warn' | 'bad' | 'neutral';

export function opportunityStatus(value?: string): { label: string; tone: HealthTone; rank: number | null } {
  switch (value?.trim().toLowerCase()) {
    case 'green': return { label: 'Sana', tone: 'ok', rank: 1 };
    case 'yellow': return { label: 'En atención', tone: 'warn', rank: 2 };
    case 'red': return { label: 'Crítica', tone: 'bad', rank: 3 };
    default: return { label: value || 'Sin dato', tone: 'neutral', rank: null };
  }
}
export function opportunityRisks(value?: string) {
  return (value ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    const match = line.match(/^(low|medium|high|critical|bajo|medio|alto|crítico|critico)\s*[·:—-]\s*(.+)$/i);
    const severity = match?.[1]?.toLowerCase();
    const tone: HealthTone = ['high','alto','critical','crítico','critico'].includes(severity ?? '') ? 'bad' : ['medium','medio'].includes(severity ?? '') ? 'warn' : ['low','bajo'].includes(severity ?? '') ? 'neutral' : 'neutral';
    const label = ['high','alto'].includes(severity ?? '') ? 'Alto' : ['critical','crítico','critico'].includes(severity ?? '') ? 'Crítico' : tone === 'warn' ? 'Medio' : ['low','bajo'].includes(severity ?? '') ? 'Bajo' : 'Sin gravedad';
    const rank = label === 'Crítico' ? 4 : label === 'Alto' ? 3 : label === 'Medio' ? 2 : label === 'Bajo' ? 1 : 0;
    return { label, tone, rank, text: match?.[2] ?? line };
  });
}
export function highestOpportunityRisk(risks: ReturnType<typeof opportunityRisks>) {
  return risks.reduce<(typeof risks)[number] | undefined>((highest, risk) =>
    !highest || risk.rank > highest.rank ? risk : highest, undefined);
}
export function implementationRisk(value?: string): HealthTone {
  return value === 'Alto' ? 'bad' : value === 'Medio' ? 'warn' : value === 'Bajo' ? 'ok' : 'neutral';
}
export function implementationScore(health?: ImplementationHealth): number | null {
  const raw = health?.adobo_salud_implementacion ?? health?.adobo_salud_implementacion_basada_en_diio ?? health?.score_de_salud_de_implementacion;
  return raw != null && raw.trim() !== '' && Number.isFinite(Number(raw)) && Number(raw) >= 0 && Number(raw) <= 100 ? Number(raw) : null;
}
