export type SankeyTrendBin = { start: string; end: string; label: string };
export type SankeyTrendPoint = SankeyTrendBin & { value: number | null };
export type SankeyTrendObservation<Row> = { id: string; row: Row; days: readonly string[] };

const dayMs = 86_400_000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);
const dayTime = (day: string) => Date.parse(`${day}T00:00:00Z`);
const shortDay = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const shortMonth = new Intl.DateTimeFormat('es-CL', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const countFormat = new Intl.NumberFormat('es-CL');

export function utcSankeyDay(value: string | null | undefined) {
  const time = Date.parse(value ?? '');
  return Number.isFinite(time) ? isoDay(time) : '';
}

/** Full calendar weeks (Mon–Sun) for short ranges, full months for year views. */
export function sankeyTrendBins({ periods, readDay, month, through }: {
  periods: readonly string[]; readDay: string; month?: string; through?: string;
}) {
  const latest = [...periods].filter(period => /^\d{4}-Q[1-4]$/.test(period)).sort().at(-1);
  if (!latest) return { cadence: 'semanal', bins: [] as SankeyTrendBin[] };
  const year = Number(latest.slice(0, 4));
  const quarter = Number(latest.at(-1));
  const pickedMonth = month ? dayTime(`${month}-01`) : NaN;
  const monthDate = new Date(pickedMonth);
  const throughTime = through ? dayTime(through) + dayMs : Infinity;
  const stop = Math.min(dayTime(readDay), Date.UTC(year, quarter * 3, 1), throughTime,
    Number.isFinite(pickedMonth) ? Date.UTC(monthDate.getUTCFullYear(), monthDate.getUTCMonth() + 1, 1) : Infinity);
  const weekly = Boolean(month || through || periods.length <= 1);
  const cadence = weekly ? 'semanal' : 'mensual';
  if (!Number.isFinite(stop)) return { cadence, bins: [] as SankeyTrendBin[] };
  const end = new Date(stop);
  if (weekly) {
    const monday = stop - ((end.getUTCDay() + 6) % 7) * dayMs;
    return { cadence, bins: Array.from({ length: 8 }, (_, index) => {
      const start = monday - (8 - index) * 7 * dayMs;
      const next = start + 7 * dayMs;
      return { start: isoDay(start), end: isoDay(next), label: `${shortDay.format(start)}–${shortDay.format(next - dayMs)}` };
    }) };
  }
  return { cadence, bins: Array.from({ length: 6 }, (_, index) => {
    const start = Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 6 + index, 1);
    const next = Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 5 + index, 1);
    return { start: isoDay(start), end: isoDay(next), label: shortMonth.format(start) };
  }) };
}

export function sankeyTrendQuarters(bins: readonly SankeyTrendBin[]) {
  const result = new Set<string>();
  for (const bin of bins) {
    for (const day of [bin.start, isoDay(dayTime(bin.end) - dayMs)]) {
      result.add(`${day.slice(0, 4)}-Q${Math.ceil(Number(day.slice(5, 7)) / 3)}`);
    }
  }
  return [...result];
}

export function sankeyNodeTrend<Row>(
  bins: readonly SankeyTrendBin[], observations: readonly SankeyTrendObservation<Row>[],
  groupOf: (row: Row) => string, {
    observedOnly = false, knownFrom = '', observedDays, uncoveredDays = [],
  }: { observedOnly?: boolean; knownFrom?: string; observedDays?: readonly string[]; uncoveredDays?: readonly string[] } = {},
) {
  const contains = (bin: SankeyTrendBin, day: string) => day >= bin.start && day < bin.end;
  const counts = new Map<string, (Set<string> | undefined)[]>();
  const covered = bins.map(bin => bin.start >= knownFrom &&
    (!observedDays || observedDays.some(day => contains(bin, day))) && !uncoveredDays.some(day => contains(bin, day)));
  for (const { id, row, days } of observations) {
    for (const day of days) {
      const index = bins.findIndex(bin => contains(bin, day));
      if (index < 0) continue;
      const key = groupOf(row);
      const series = counts.get(key) ?? [];
      (series[index] ??= new Set()).add(id);
      counts.set(key, series);
    }
  }
  return (keys: Iterable<string>): SankeyTrendPoint[] => {
    const groups = [...new Set(keys)].map(key => counts.get(key));
    return bins.map((bin, index) => {
      const ids = new Set(groups.flatMap(group => [...(group?.[index] ?? [])]));
      const value = !covered[index] || (observedOnly && !ids.size) ? null : ids.size;
      return { ...bin, value };
    });
  };
}

export function sankeyTrendSummary(points: readonly SankeyTrendPoint[]) {
  return points.length ? `Negocios por período. ${points.map(point =>
    `${point.label}: ${point.value === null ? 'sin cobertura' : countFormat.format(point.value)}`,
  ).join(' · ')}` : 'Sin historial comparable.';
}

export function sankeyTrendCurve(points: readonly SankeyTrendPoint[], width: number, height: number) {
  const maximum = Math.max(1, ...points.map(point => point.value ?? 0));
  let previous: { x: number; y: number } | undefined;
  let segmentStarted = false;
  const commands: string[] = [];
  points.forEach((point, index) => {
    if (point.value === null) { previous = undefined; segmentStarted = false; return; }
    const x = index * width / Math.max(1, points.length - 1);
    const y = height - 1 - (height - 2) * point.value / maximum;
    if (previous) {
      const middle = (previous.x + x) / 2;
      if (!segmentStarted) commands.push(`M${previous.x},${previous.y}`);
      commands.push(`C${middle},${previous.y} ${middle},${y} ${x},${y}`);
      segmentStarted = true;
    }
    previous = { x, y };
  });
  return commands.join(' ');
}
