import { LOST_STAGES, WON_STAGES } from './commercial-outcomes';
import { nativeTime, type PipelineDeal } from './pipeline-analysis';

export type CohortMode = 'period' | 'week' | 'day';
export type CohortDates = { start: string; end: string };
const dayMs = 86_400_000;
const localDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Coyhaique', year: 'numeric', month: '2-digit', day: '2-digit',
});
const isoDay = (timestamp: number) => new Date(timestamp).toISOString().slice(0, 10);
const dayTime = (day: string) => Date.parse(`${day}T00:00:00Z`);

export function pipelineLocalDay(value: string) {
  const timestamp = nativeTime(value);
  if (!Number.isFinite(timestamp)) return '';
  const parts = localDate.formatToParts(timestamp);
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)?.value).join('-');
}

export function pipelineCohortDates(periods: string[], readAt: string, mode: Exclude<CohortMode, 'period'>): CohortDates[] {
  const latest = pipelineLocalDay(readAt);
  const windows: CohortDates[] = [];
  for (const period of [...new Set(periods)].sort()) {
    const match = /^(20\d{2})-Q([1-4])$/.exec(period);
    if (!match) continue;
    const month = (Number(match[2]) - 1) * 3;
    const end = Date.UTC(Number(match[1]), month + 3, 1);
    for (let cursor = Date.UTC(Number(match[1]), month, 1); cursor < end;) {
      const start = isoDay(cursor);
      if (start > latest) break;
      const dayOfWeek = new Date(cursor).getUTCDay();
      const length = mode === 'day' ? 1 : (7 - (dayOfWeek + 6) % 7);
      const next = Math.min(end, cursor + length * dayMs);
      const last = windows.at(-1);
      const stop = isoDay(Math.min(next - dayMs, dayTime(latest)));
      if (mode === 'week' && dayOfWeek !== 1 && last && dayTime(last.end) + dayMs === cursor) last.end = stop;
      else windows.push({ start, end: stop });
      cursor = next;
    }
  }
  return windows;
}

export function choosePipelineCohort(windows: CohortDates[], day: string) {
  const next = windows.findIndex(window => window.end >= day);
  return next < 0 ? Math.max(0, windows.length - 1) : next;
}

export function scopePipelineCohort<T>(rows: T[], dates: CohortDates | null, dateOf: (row: T) => string) {
  return dates ? rows.filter(row => {
    const day = dateOf(row);
    return day >= dates.start && day <= dates.end;
  }) : rows;
}

/** Compare completed windows of equal length and weekday alignment, within the loaded quarter scope. */
export function previousPipelineCohorts(windows: CohortDates[], index: number, readAt: string) {
  const selected = windows[index];
  if (!selected || selected.end >= pipelineLocalDay(readAt)) return [];
  const span = dayTime(selected.end) - dayTime(selected.start);
  return windows.slice(0, index).filter(window =>
    (dayTime(selected.start) - dayTime(window.start)) % (7 * dayMs) === 0 &&
    dayTime(window.end) - dayTime(window.start) === span
  ).slice(-4);
}

export function pipelineClosedStatus(deal: PipelineDeal) {
  if (!deal.commercial) return null;
  if (WON_STAGES.has(deal.stage)) return 'won';
  if (LOST_STAGES.has(deal.stage) && deal.stage !== '178228041') return 'lost';
  return null;
}

export function pipelineCohortAge(dates: CohortDates | null, readAt: string) {
  return dates ? (dayTime(pipelineLocalDay(readAt)) - dayTime(dates.end)) / dayMs : null;
}
