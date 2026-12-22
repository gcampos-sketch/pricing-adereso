import type { ClientProgressCompany } from './client-progress';

export const companyValue = (company: ClientProgressCompany, source: 'adobo' | 'opportunity', label: string) =>
  company[source]?.find(item => item.label === label)?.value?.trim() || null;

export function companyNumber(company: ClientProgressCompany, source: 'adobo' | 'opportunity', label: string) {
  const raw = companyValue(company, source, label);
  if (raw === null) return null;
  const value = Number(raw.replace(/\/100$/, '').replace(',', '.'));
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export const companyScore = (company: ClientProgressCompany) => {
  const value = companyNumber(company, 'adobo', 'Salud empresa');
  return value !== null && value <= 100 ? value : null;
};
export const companyRisk = (company: ClientProgressCompany) => {
  const value = companyValue(company, 'adobo', 'Nivel de riesgo');
  return value === 'Alto' || value === 'Medio' || value === 'Bajo' ? value : 'Sin evaluar';
};
export const companyTrend = (company: ClientProgressCompany) => {
  const value = companyValue(company, 'adobo', 'Tendencia salud');
  return value === 'Mejora' || value === 'Estable' || value === 'Empeora' ? value : 'Sin evaluar';
};
export const companyHasDiio = (company: ClientProgressCompany) => Boolean(companyValue(company, 'opportunity', 'Salud de la cuenta'));
export const companyCritical = (company: ClientProgressCompany) => (companyNumber(company, 'opportunity', 'Riesgos críticos abiertos') ?? 0) > 0;
export const companyOverdue = (company: ClientProgressCompany) => ['Vencidos de Adereso', 'Vencidos del cliente'].some(label => (companyNumber(company, 'opportunity', label) ?? 0) > 0);
export const companyExpansion = (company: ClientProgressCompany) => (companyNumber(company, 'opportunity', 'Potencial de expansión') ?? 0) > 0;
export const companyAttention = (company: ClientProgressCompany) => companyRisk(company) === 'Alto' || companyCritical(company) || company.criticalIncident === 'Sí';

export type CompanyFilter = 'all' | 'attention' | 'critical' | 'overdue' | 'expansion' | 'unscored' | 'diio' | 'Alto' | 'Medio' | 'Bajo' | 'Sin evaluar' | 'Mejora' | 'Estable' | 'Empeora' | 'trend-unknown';
export function matchesCompanyFilter(company: ClientProgressCompany, filter: CompanyFilter): boolean {
  switch (filter) {
    case 'all': return true;
    case 'attention': return companyAttention(company);
    case 'critical': return companyCritical(company) || company.criticalIncident === 'Sí';
    case 'overdue': return companyOverdue(company);
    case 'expansion': return companyExpansion(company);
    case 'unscored': return companyScore(company) === null;
    case 'diio': return companyHasDiio(company);
    case 'Alto': case 'Medio': case 'Bajo': case 'Sin evaluar': return companyRisk(company) === filter;
    case 'trend-unknown': return companyTrend(company) === 'Sin evaluar';
    default: return companyTrend(company) === filter;
  }
}
export function compareClientPriority(a: ClientProgressCompany, b: ClientProgressCompany) {
  return Number(companyAttention(b)) - Number(companyAttention(a))
    || Number(companyOverdue(b)) - Number(companyOverdue(a))
    || Number(companyTrend(b) === 'Empeora') - Number(companyTrend(a) === 'Empeora')
    || (companyScore(a) ?? Infinity) - (companyScore(b) ?? Infinity)
    || a.name.localeCompare(b.name, 'es');
}

// Native property versions only. A blank/conflicted/undated version never becomes a low-risk account.
export function riskAt(company: ClientProgressCompany, cutoff: number) {
  const history = company.riskHistory;
  if (!history?.length || history.some(version => !Number.isFinite(Date.parse(version.at)))) return 'Sin evaluar';
  const versions = history.filter(version => Date.parse(version.at) <= cutoff);
  if (!versions.length) return 'Sin evaluar';
  const latest = Math.max(...versions.map(version => Date.parse(version.at)));
  const values = [...new Set(versions.filter(version => Date.parse(version.at) === latest).map(version => version.value))];
  const value = values.length === 1 ? values[0] : undefined;
  return value === 'Alto' || value === 'Medio' || value === 'Bajo' ? value : 'Sin evaluar';
}

export function companyRiskMonths(companies: ClientProgressCompany[], asOf: string) {
  const now = new Date(asOf);
  if (!Number.isFinite(now.valueOf())) return [];
  const parts = new Intl.DateTimeFormat('en-CA', { year:'numeric', month:'numeric', timeZone:'America/Coyhaique' }).formatToParts(now);
  const year = Number(parts.find(p=>p.type==='year')?.value), month = Number(parts.find(p=>p.type==='month')?.value);
  const result = [];
  for (let delta=5; delta>=0; delta--) {
    const start = new Date(Date.UTC(year,month-1-delta,1,3));
    // Compare month-end in the account reporting timezone, including DST.
    const next = new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,1,0));
    const offsetAt = (instant:number) => {
      const zone = new Intl.DateTimeFormat('en-US',{timeZone:'America/Coyhaique',timeZoneName:'longOffset'}).formatToParts(instant).find(p=>p.type==='timeZoneName')?.value;
      const match = zone?.match(/GMT([+-])(\d\d):(\d\d)/);
      return match ? (match[1]==='-'?-1:1)*(Number(match[2])*60+Number(match[3]))*60_000 : 0;
    };
    const end = next.valueOf() - offsetAt(next.valueOf()) - 1;
    const cutoff = Math.min(now.valueOf(),end);
    const counts = {'Alto':0,'Medio':0,'Bajo':0,'Sin evaluar':0};
    for (const company of companies) counts[riskAt(company,cutoff) as keyof typeof counts]++;
    result.push({label:new Intl.DateTimeFormat('es-CL',{month:'short',year:'2-digit',timeZone:'UTC'}).format(start), counts, partial:delta===0});
  }
  return result;
}
