import { currentMonthKey } from './deal-month-summary';
import { nativeTime, overviewLosses, overviewMilestones, overviewOrigin, type PipelineDeal } from './pipeline-analysis';

type TrendDeal = Pick<PipelineDeal, 'id' | 'createdAt' | 'source' | 'motion' | 'industry' | 'segment' | 'entries'>;
type TrendScope = Pick<TrendDeal, 'source' | 'motion' | 'industry' | 'segment'>;
type TrendGroup = { scope: TrendScope; series: Record<string, number[]> };
export type PipelineTrendReport = { months: string[]; groups: TrendGroup[] };
export const originTrendKey = (label: string) => `Origen / fuente:${label}`;

const dateEvents = [...overviewMilestones, ...overviewLosses];

export function buildPipelineTrends(deals: TrendDeal[], now: number): PipelineTrendReport {
  const months = Array.from({ length: 6 }, (_, index) => currentMonthKey(now, index - 6));
  const monthIndex = new Map(months.map((month, index) => [month, index]));
  const monthCache = new Map<number, string>();
  const groups = new Map<string, TrendGroup>();

  for (const deal of new Map(deals.map(row => [row.id, row])).values()) {
    const { motion, source, industry, segment } = deal;
    const scope = { motion, source, industry, segment };
    const key = JSON.stringify(scope);
    const count = (label: string, time: number) => {
      if (!Number.isFinite(time) || time > now) return;
      const month = monthCache.get(time) ?? currentMonthKey(time);
      monthCache.set(time, month);
      const index = monthIndex.get(month);
      if (index === undefined) return;
      const group = groups.get(key) ?? { scope, series: {} };
      const values = group.series[label] ?? (group.series[label] = months.map(() => 0));
      values[index] = values[index]! + 1;
      groups.set(key, group);
    };

    count(originTrendKey(overviewOrigin(deal)), nativeTime(deal.createdAt));
    for (const [label, ids] of dateEvents) {
      const dates = ids.map(id => nativeTime(deal.entries[id])).filter(time => Number.isFinite(time) && time <= now);
      if (dates.length) count(label, Math.min(...dates));
    }
  }
  return { months, groups: [...groups.values()] };
}

export function sumPipelineTrends(report: PipelineTrendReport, includes: (scope: TrendScope) => boolean) {
  const totals = new Map<string, number[]>();
  for (const { scope, series } of report.groups) {
    if (!includes(scope)) continue;
    for (const [label, values] of Object.entries(series)) {
      const counts = totals.get(label) ?? report.months.map(() => 0);
      values.forEach((value, index) => { counts[index] = counts[index]! + value; });
      totals.set(label, counts);
    }
  }
  return totals;
}

export function pipelineTrendChange(values: readonly number[]) {
  const first = values.slice(0, 3).reduce((total, count) => total + count, 0);
  const last = values.slice(3).reduce((total, count) => total + count, 0);
  const fraction = first >= 5 ? (last - first) / first : null;
  const direction = first === 0 ? (last ? 'new' : 'none')
    : fraction === null ? 'low'
    : Math.abs(fraction) < 0.1 ? 'flat' : fraction > 0 ? 'up' : 'down';
  return { first, last, fraction, direction } as const;
}
