import { formatTrendValue } from '@/lib/chart-trend';
import { pipelineTrendChange } from '@/lib/pipeline-stage-trends';

const monthFormat = new Intl.DateTimeFormat('es-CL', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const percent = new Intl.NumberFormat('es-CL', { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' });
const trendLabel = {
  up: 'Al alza', down: 'A la baja', flat: 'Estable', low: 'Base baja', new: 'Desde cero', none: 'Sin registros',
};

export function pipelineTrendDetails(months: string[], values: number[]) {
  const change = pipelineTrendChange(values);
  const monthLabels = months.map(month => monthFormat.format(new Date(`${month}-01T12:00:00Z`)));
  const basis = `Primeros 3 meses: ${change.first} deals. Últimos 3: ${change.last} deals.`;
  const method = change.fraction === null
    ? 'La variación porcentual se muestra a partir de 5 deals en los primeros 3 meses.'
    : `${percent.format(change.fraction)} = (últimos 3 − primeros 3) ÷ primeros 3. Estable si el cambio absoluto es menor al 10%.`;
  return { change, monthLabels, summary: `${trendLabel[change.direction]}. ${basis} ${method}` };
}

export function PipelineStageTrend({ x, y, values, details }: {
  x: number; y: number; values: number[]; details: ReturnType<typeof pipelineTrendDetails>;
}) {
  const { change, monthLabels, summary } = details;
  const max = Math.max(1, ...values);
  const points = values.map((value, index) => ({ x: 5 + index * 17, y: 17 - 14 * value / max }));
  const path = points.map((point, index) => {
    const previous = points[index - 1];
    if (!previous) return `M${point.x},${point.y}`;
    const mid = (previous.x + point.x) / 2;
    return `C${mid},${previous.y} ${mid},${point.y} ${point.x},${point.y}`;
  }).join(' ');
  const visibleChange = change.direction === 'up' || change.direction === 'down'
    ? `${change.direction === 'up' ? '↑' : '↓'} ${percent.format(change.fraction!)}`
    : trendLabel[change.direction];

  return <g transform={`translate(${x},${y})`} className="pipeline-stage-trend" aria-hidden="true">
    <path d={path} className="pipeline-stage-spark" />
    {points.map((point, index) => <g key={monthLabels[index]}>
      <title>{monthLabels[index]} · {formatTrendValue(values[index]!, 'number')} deals</title>
      <rect className="pipeline-stage-hit" x={point.x - 7} y={-1} width={15} height={21} />
      <circle className="pipeline-stage-dot" cx={point.x} cy={point.y} r={2} />
    </g>)}
    <g className="pipeline-stage-chip" data-direction={change.direction}>
      <title>{summary}</title>
      <rect x={0} y={21} width={79} height={14} rx={7} />
      <text x={39.5} y={31} textAnchor="middle">{visibleChange}</text>
    </g>
  </g>;
}
