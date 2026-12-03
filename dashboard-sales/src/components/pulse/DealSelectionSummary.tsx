import {useId, useState, type ReactNode} from 'react';
import type { dealSelectionTotal, SelectionQuota } from '@/lib/deal-selection-total';

const money = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);

export function DealSelectionSummary({ summary, quota, onClear, actions, compact = false }: {
  summary: ReturnType<typeof dealSelectionTotal>;
  quota?: SelectionQuota | null;
  onClear: () => void;
  actions?:ReactNode;
  compact?:boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const breakdownId = useId();
  if (!summary.count) return null;
  const scenario = quota && summary.total !== null && summary.contribution !== null
    ? {won:quota.won, contribution:summary.contribution, total:summary.total}
    : null;
  const attainment = summary.attainment !== null && Number.isFinite(summary.attainment) ? summary.attainment : null;
  const progress = attainment === null ? 0 : Math.max(0, Math.min(100, attainment));
  const currentAttainment = quota && quota.quota > 0 ? quota.won / quota.quota * 100 : 0;
  const tone = attainment !== null && attainment > 80 ? 'green' : attainment !== null && attainment > 40 ? 'yellow' : 'red';
  const amounts = scenario ? (
      <div className="selection-equation">
        <div className="selection-term"><span>Ganado actual</span><strong>{money(scenario.won)}</strong></div>
        <span className="selection-operator" aria-label="más">+</span>
        <div className="selection-term"><span>Si ganas los marcados</span><strong>{money(scenario.contribution)}</strong></div>
        <span className="selection-operator" aria-label="igual a">=</span>
        <div className="selection-term selection-result">
          <span>Total proyectado</span><strong>{money(scenario.total)}</strong>
          {compact && attainment !== null ? <small className="selection-forecast-attainment">{attainment.toFixed(1)}% de cuota</small> : null}
        </div>
      </div>
    ) : <div className="selection-term"><span>MRR de los marcados</span><strong>{money(summary.amount)}</strong></div>;
  const breakdown = scenario && (attainment !== null || summary.otfBonus > 0 || summary.excluded > 0) ? <>
      {attainment !== null ? <div className="selection-quota-progress" data-tone={tone}>
        <div className="selection-quota-label"><span>Ganado actual: {currentAttainment.toFixed(1)}%</span><strong>Escenario: {attainment.toFixed(1)}% de cuota</strong></div>
        <div className="selection-quota-track" role="progressbar" aria-label="Avance de cuota si ganas los deals marcados" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-valuetext={`${attainment.toFixed(1)}% de cuota en el escenario; ganado actual ${currentAttainment.toFixed(1)}%`}>
          <span className="selection-quota-fill" style={{ width: `${progress}%` }} />
          <span className="selection-quota-current" style={{ left: `${Math.max(0, Math.min(100, currentAttainment))}%` }} title={`Ganado actual: ${currentAttainment.toFixed(1)}%`} />
        </div>
      </div> : null}
      {summary.otfBonus > 0 || summary.excluded > 0 ? <div className="selection-details">
        {summary.otfBonus > 0 ? <span>Los marcados suman {money(scenario.contribution - summary.otfBonus)} MRR + {money(summary.otfBonus)} de OTF/12.</span> : null}
        {summary.excluded > 0 ? <span title="Ya ganados, fuera del período seleccionado, fuera del pipeline abierto o no elegibles para cuota.">{summary.excluded} {summary.excluded === 1 ? 'deal marcado no suma' : 'deals marcados no suman'} a este escenario.</span> : null}
      </div> : null}
    </> : null;
  return <section className="deal-selection-total" data-compact={compact} data-tone={tone} aria-label={scenario ? 'Escenario si ganas los deals marcados' : 'Resumen de los deals marcados'} aria-live={compact ? undefined : 'polite'}>
    <div className="selection-heading">
      <span><strong>{scenario ? 'Escenario' : 'Selección'}</strong> · {summary.count} {summary.count === 1 ? 'deal marcado' : 'deals marcados'}{quota ? ` · ${quota.label}` : ''}</span>
      <button type="button" onClick={onClear}>Limpiar selección</button>
    </div>
    {compact ? <>
      <div className="selection-preview" aria-live="polite" aria-atomic="true">{amounts}</div>
      {breakdown || actions ? <div className="selection-tools">
        {breakdown ? <button type="button" className="selection-expand" aria-expanded={expanded} aria-controls={breakdownId} onClick={()=>setExpanded(value=>!value)}><span aria-hidden="true">{expanded ? '−' : '+'}</span> {expanded ? 'Ocultar desglose' : 'Ver desglose'}{summary.excluded > 0 ? ` · ${summary.excluded} sin aporte` : ''}</button> : null}
        {actions}
      </div> : null}
      {breakdown ? <div className="selection-breakdown" id={breakdownId} hidden={!expanded} tabIndex={0} role="region" aria-label="Desglose del escenario">{breakdown}</div> : null}
    </> : <>{amounts}{breakdown}{actions}</>}
  </section>;
}
