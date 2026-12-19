import { useId, type CSSProperties } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { type CohortDates, type CohortMode } from '@/lib/pipeline-cohorts';
import { type diagnosePipelineCohort } from '@/lib/pipeline-cohort-diagnosis';
import { type PipelineDeal } from '@/lib/pipeline-analysis';

const dateFormat = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const number = new Intl.NumberFormat('es-CL');
const fitNumber = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 2 });
const fitValue = (median: number | null) => median === null ? 'Sin dato' : `${fitNumber.format(median)} / 100`;
const coverage = (group: { evaluated: number; deals: PipelineDeal[] }) => `${number.format(group.evaluated)} de ${number.format(group.deals.length)} evaluados`;
const dayLabel = (day: string) => dateFormat.format(new Date(`${day}T12:00:00Z`));
const dateLabel = (dates: CohortDates) => dates.start === dates.end ? dayLabel(dates.start) : `${dayLabel(dates.start)} – ${dayLabel(dates.end)}`;
const tierHeight = 32;
const modes = [['period', 'Período'], ['week', 'Semana'], ['day', 'Día']] as const;

export type TimeControlProps = {
  mode: CohortMode;
  windows: CohortDates[];
  index: number;
  rangeLabel: string;
  onMode: (mode: CohortMode) => void;
  onIndex: (index: number) => void;
  onDate: (date: string) => void;
};

export function PipelineTimeControl({ mode, windows, index, rangeLabel, onMode, onIndex, onDate }: TimeControlProps) {
  const selected = mode === 'period' ? null : windows[index];
  const period = selected ? dateLabel(selected) : rangeLabel;
  return <div className="pipeline-time-control" aria-label="Fecha de creación">
    <div className="pipeline-time-heading">
      <strong><CalendarDays size={15} aria-hidden="true" /> Fecha de creación</strong>
      <div className="pipeline-time-modes" role="group" aria-label="Granularidad de fecha">
        {modes.map(([key, label]) => <button key={key} type="button" aria-pressed={mode === key} onClick={() => onMode(key)}>{label}</button>)}
      </div>
      <output aria-live="polite">{period}</output>
    </div>
    {mode !== 'period' && !selected && <p className="pipeline-analysis-note">Aún no hay fechas transcurridas en este período.</p>}
    {selected && <div className="pipeline-time-slider">
      <button className="tab" type="button" aria-label="Fecha anterior" disabled={index === 0} onClick={() => onIndex(index - 1)}><ChevronLeft size={17} /></button>
      <input type="range" min={0} max={windows.length - 1} value={index}
        aria-label={mode === 'week' ? 'Deslizar por semana' : 'Deslizar por día'} aria-valuetext={period}
        onChange={event => onIndex(Number(event.target.value))} />
      <button className="tab" type="button" aria-label="Fecha siguiente" disabled={index >= windows.length - 1} onClick={() => onIndex(index + 1)}><ChevronRight size={17} /></button>
      <input type="date" aria-label="Ir a fecha de creación" min={windows[0]?.start} max={windows.at(-1)?.end}
        value={selected.end} onChange={event => { if (event.target.value) onDate(event.target.value); }} />
    </div>}
  </div>;
}

type Tier = { label: string; deals: PipelineDeal[] };
export function PipelineFunnelReadout({ tiers, timeControl, diagnosis, onOpen }: {
  tiers: Tier[];
  timeControl: TimeControlProps;
  diagnosis: ReturnType<typeof diagnosePipelineCohort>;
  onOpen: (label: string, deals: PipelineDeal[], trigger: Element) => void;
}) {
  const gradient = useId();
  const max = Math.max(1, ...tiers.map(tier => tier.deals.length));
  return <section className="pipeline-funnel-readout" aria-label="Embudo y diagnóstico">
    <div className="pipeline-funnel-card">
      <h3 className="pulse-h2">Embudo 3D por hitos</h3>
      <p className="pipeline-analysis-note">Cada nivel cuenta deals de la cohorte con ese hito registrado. Algunos deals saltan etapas.</p>
      <PipelineTimeControl {...timeControl} />
      <div className="pipeline-funnel-pair" style={{ "--funnel-tier-height": `${tierHeight}px` } as CSSProperties}>
        <svg viewBox={`0 0 240 ${tiers.length * tierHeight}`} height={tiers.length * tierHeight} preserveAspectRatio="none" role="img" aria-label="Embudo proporcional a la cantidad de deals en cada etapa">
          <defs>
            <linearGradient id={gradient}>
              <stop offset="0" stopColor="#464098" />
              <stop offset=".57" stopColor="#8175df" />
              <stop offset="1" stopColor="#4f49a6" />
            </linearGradient>
          </defs>
          {tiers.map(({ label, deals }, index) => <g key={label} transform={`translate(120 ${index * tierHeight})`}>
            <g className="pipeline-funnel-tier" style={{ transform: `scaleX(${deals.length / max})` }}>
              <path d="M-111 8 L-100 23 A100 6 0 0 0 100 23 L111 8 Z" fill={`url(#${gradient})`} />
              <ellipse cy="8" rx="111" ry="6" fill="#a49cf7" />
            </g>
          </g>)}
        </svg>
        <ol className="pipeline-funnel-counts">
          {tiers.map(({ label, deals }) => <li key={label}>
            <button type="button" disabled={!deals.length} onClick={event => onOpen(label, deals, event.currentTarget)}>
              <span>{label}</span><strong>{number.format(deals.length)}</strong>
            </button>
          </li>)}
        </ol>
      </div>
    </div>
    <div className="pipeline-funnel-card pipeline-funnel-diagnosis">
      <h3 className="pulse-h2">Dónde enfocar</h3>
      <dl className="pipeline-diagnosis-metrics">
        {diagnosis.metrics.map(metric => <div key={metric.label} tabIndex={0} aria-label={`${metric.label}: ${metric.value}. ${metric.detail}`} title={metric.detail}>
          <dt>{metric.label}</dt><dd>{metric.value}</dd>
        </div>)}
      </dl>
      {diagnosis.findings.length > 0 && <ul className="pipeline-diagnosis-findings">
        {diagnosis.findings.map(({ label, text }) => <li key={label}>
          <strong>{label}</strong><span>{text}</span>
          {label === 'Pérdidas' && diagnosis.budgetFit && (() => {
            const { budget, lost, won } = diagnosis.budgetFit;
            return <div className="pipeline-budget-fit" aria-label="Fit Adereso actual por resultado">
              <div className="pipeline-budget-fit-head">
                <button type="button" onClick={event => onOpen('Perdidos por presupuesto', budget.deals, event.currentTarget)}>
                  <span>Perdidos por presupuesto</span>
                  <strong>{number.format(budget.deals.length)} de {number.format(lost.deals.length)}</strong>
                  <small>{new Intl.NumberFormat('es-CL', { style: 'percent', maximumFractionDigits: 0 }).format(budget.deals.length / lost.deals.length)} de las pérdidas</small>
                </button>
                <div>
                  <span>Fit Adereso · Mediana</span>
                  <strong>{fitValue(budget.median)}</strong>
                  <small>{coverage(budget)}</small>
                </div>
              </div>
              <div className="pipeline-budget-fit-comparison">
                <strong>Comparativa · ICP Score actual</strong>
                {([['Perdidos por presupuesto', budget], ['Todos los perdidos', lost], ['Ganados', won]] as const).map(([name, group]) =>
                  <button key={name} type="button" disabled={!group.deals.length} onClick={event => onOpen(name, group.deals, event.currentTarget)}>
                    <span>{name}<small>{coverage(group)}</small></span><strong>{fitValue(group.median)}</strong>
                  </button>
                )}
              </div>
              <small>Score actual de HubSpot, no histórico al cierre. Un fit bajo sugiere revisar calificación; un fit alto invita a revisar precio y valor percibido. No prueba causalidad.</small>
            </div>;
          })()}
        </li>)}
      </ul>}
      {diagnosis.recent && <p className="pipeline-analysis-note">Cohorte reciente. Dale tiempo para madurar antes de evaluar reunión y cierre.</p>}
      {!diagnosis.findings.length && !diagnosis.recent && <p className="pipeline-analysis-note">Todavía hay poca evidencia para priorizar un cuello de botella con estos filtros.</p>}
      <details className="pipeline-analysis-methodology"><summary>Cómo leer el diagnóstico</summary>
        <p>El volumen compara hasta cuatro ventanas completas equivalentes dentro del período. El WR usa el estado actual de los cierres de la cohorte. ICP usa el ajuste actual en HubSpot. La mediana de Fit Adereso usa adobo_icp_score (0–100), omite datos ausentes o inválidos y compara todos los cierres de cada grupo, incluso los de monto cero. Para evaluar respuestas, cruza la captación con la actividad de prospección.</p>
      </details>
    </div>
  </section>;
}
