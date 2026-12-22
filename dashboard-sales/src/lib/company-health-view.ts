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

/** The indicator follows the native risk selector, never an invented score threshold. */
export function adoboRiskIndicator(risk?: string | null): { label: string; tone: CompanyHealthTone } {
  const value = risk?.trim() || 'Sin dato';
  const tone = companyHealthTone(value, 'adobo');
  const label = tone === 'critical' ? 'Riesgo alto' : tone === 'warning' ? 'Riesgo medio'
    : tone === 'ok' ? 'Riesgo bajo' : value;
  return { label, tone };
}

/** Only the verified HubSpot enum; do not interpret unknown Diio numeric scores. */
export function companySentimentIndicator(value?: string | null): { label: string; tone: CompanyHealthTone; rank: number | null } {
  switch (value) {
    case 'feliz': return { label: 'Feliz', tone: 'ok', rank: 2 };
    case 'neutro': return { label: 'Neutro', tone: 'warning', rank: 1 };
    case 'enojado': return { label: 'Enojado', tone: 'critical', rank: 0 };
    default: return { label: 'Sin dato', tone: 'neutral', rank: null };
  }
}

export function compareCompanySentiment(a?: string | null, b?: string | null, descending = false) {
  const left = companySentimentIndicator(a).rank, right = companySentimentIndicator(b).rank;
  if (left === null || right === null) return Number(left === null) - Number(right === null);
  return (descending ? -1 : 1) * (left - right);
}

const healthOrder: Record<CompanyHealthTone, number> = {
  churn: 0, 'flight-risk': 1, critical: 2, warning: 3, ok: 4, neutral: 5,
};
const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

/** More urgent native labels first; missing data is always last, without inferring status. */
export function compareCompanyHealth(a: string, b: string, source: CompanyHealthSource, reverse = false): number {
  const aTone = companyHealthTone(a, source);
  const bTone = companyHealthTone(b, source);
  // Unknown or unvalidated states never become the most healthy on reversal.
  return Number(normalized(a) === 'sin dato') - Number(normalized(b) === 'sin dato') ||
    Number(aTone === 'neutral') - Number(bTone === 'neutral') ||
    (reverse ? -1 : 1) * (healthOrder[aTone] - healthOrder[bTone]) ||
    collator.compare(a, b);
}

export const companyListSortOptions = [
  { id: 'name-asc', label: 'Nombre · A–Z' },
  { id: 'name-desc', label: 'Nombre · Z–A' },
  { id: 'cs-critical', label: 'Salud CS · críticas primero' },
  { id: 'cs-healthy', label: 'Salud CS · saludables primero' },
  { id: 'diio-critical', label: 'Salud Diio · críticas primero' },
  { id: 'diio-healthy', label: 'Salud Diio · saludables primero' },
  { id: 'adobo-critical', label: 'Riesgo Adobo · alto primero' },
  { id: 'adobo-healthy', label: 'Riesgo Adobo · bajo primero' },
  { id: 'score-asc', label: 'Score Adobo · menor primero' },
  { id: 'score-desc', label: 'Score Adobo · mayor primero' },
] as const;
export type CompanyListSort = typeof companyListSortOptions[number]['id'];

export type CompanyListSortRecord = {
  name: string;
  pinned: boolean;
  health: Record<CompanyHealthSource, string>;
  score?: string | null;
};

function parseScore(score?: string | null): number | null {
  const match = score?.trim().match(/^(\d{1,3}(?:[.,]\d+)?)\/100$/);
  if (!match) return null;
  const value = Number(match[1]!.replace(',', '.'));
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;
}

/** Pinned accounts remain first; all other rows use the requested native source and order. */
export function compareCompanyList(a: CompanyListSortRecord, b: CompanyListSortRecord, sort: CompanyListSort): number {
  const pins = Number(b.pinned) - Number(a.pinned);
  if (pins) return pins;
  const name = collator.compare(a.name, b.name);
  if (sort === 'name-asc' || sort === 'name-desc') return sort === 'name-asc' ? name : -name;
  if (sort === 'score-asc' || sort === 'score-desc') {
    const av = parseScore(a.score), bv = parseScore(b.score);
    if (av === null || bv === null) return Number(av === null) - Number(bv === null) || name;
    return (sort === 'score-asc' ? av - bv : bv - av) || name;
  }
  const source: CompanyHealthSource = sort.startsWith('cs-') ? 'cs' : sort.startsWith('diio-') ? 'diio' : 'adobo';
  return compareCompanyHealth(a.health[source], b.health[source], source, sort.endsWith('-healthy')) || name;
}
