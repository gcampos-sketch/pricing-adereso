export type CompanyHealthSource = 'cs' | 'diio' | 'adobo';

export type CompanyHealthTone = 'churn' | 'flight-risk' | 'critical' | 'warning' | 'ok' | 'neutral';

const normalized = (value: string) => value.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function companyHealthTone(value: string, source: CompanyHealthSource): CompanyHealthTone {
  const key = normalized(value);
  if (source === 'adobo') return key === 'alto' ? 'critical' : key === 'medio' ? 'warning' : key === 'bajo' ? 'ok' : 'neutral';
  if (source === 'cs') {
    if (key === 'churn') return 'churn';
    if (key === 'riesgo fuga') return 'flight-risk';
  }
  return ['bajo', 'critica', 'critico', 'red'].includes(key) ? 'critical'
    : ['medio', 'requiere atencion', 'yellow'].includes(key) ? 'warning'
    : ['alto', 'sana', 'sano', 'green'].includes(key) ? 'ok' : 'neutral';
}

const healthOrder: Record<CompanyHealthTone, number> = {
  churn: 0, 'flight-risk': 1, critical: 2, warning: 3, ok: 4, neutral: 5,
};
const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

/** More urgent native labels first; missing data is always last, without inferring status. */
export function compareCompanyHealth(a: string, b: string, source: CompanyHealthSource): number {
  return Number(normalized(a) === 'sin dato') - Number(normalized(b) === 'sin dato') ||
    healthOrder[companyHealthTone(a, source)] - healthOrder[companyHealthTone(b, source)] ||
    collator.compare(a, b);
}
