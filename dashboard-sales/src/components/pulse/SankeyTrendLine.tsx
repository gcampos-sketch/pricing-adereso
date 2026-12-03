import { sankeyTrendCurve, type SankeyTrendPoint } from '@/lib/sankey-trends';
import './SankeyTrendLine.css';

export function SankeyTrendLine({ points, x, y, width, height = 13 }: {
  points: readonly SankeyTrendPoint[]; x: number; y: number; width: number; height?: number;
}) {
  const path = sankeyTrendCurve(points, width, height);
  return <g className="sankey-node-trend" transform={`translate(${x},${y})`} aria-hidden="true">
    {path ? <path d={path} /> : <text y={height - 2}>Sin serie</text>}
  </g>;
}
