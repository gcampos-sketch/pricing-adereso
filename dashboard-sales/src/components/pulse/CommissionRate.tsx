import { useId, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useCommissionTarget } from '@/hooks/use-commission-preference';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { COMMISSION_BANDS, commissionRate } from '@/lib/quarter-performance';
import { COMMISSIONS_HASH } from '@/lib/report-navigation';

const percent = (value: number) => `${value.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const factor = (value: number) => `×${value.toLocaleString('es-CL', { maximumFractionDigits: 5 })}`;

export function CommissionRate({ attainment, scope, simulated = false, chipLabel, showReportLink = false, targetPreview }: { attainment: number | null; scope: string; simulated?: boolean; chipLabel?: string; showReportLink?: boolean; targetPreview?: string }) {
  const [savedTarget, setTarget] = useCommissionTarget(scope);
  const target = targetPreview ?? savedTarget;
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const targetId = useId();
  // Attainment determines the factor even when no personal target is configured.
  const current = commissionRate(attainment, 0);
  const targetValue = target.trim() ? Number(target) : null;
  const validTarget = targetValue !== null && Number.isFinite(targetValue) && targetValue >= 0 && targetValue <= 100;
  const result = commissionRate(attainment, targetValue);
  const tableTarget = validTarget ? targetValue : 9.09;
  const trigger = (
    <PopoverTrigger asChild>
      <button type="button" className="commission-factor-chip" title={chipLabel ? undefined : 'Ver tabla y detalle de comisión'}>
        <span>{chipLabel ?? (simulated ? 'Factor simulado' : 'Factor comisión')}</span>
        <strong>{current ? `${factor(current.factor)}${current.asterisk ? '*' : ''}` : 'Sin datos'}</strong>
      </button>
    </PopoverTrigger>
  );

  return <div className="commission-inline" style={showReportLink ? { flexDirection: 'column', alignItems: 'flex-end', gap: 4 } : undefined} onClick={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()}>
      <Popover open={open} onOpenChange={setOpen}>
        {chipLabel ? <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>{trigger}</TooltipTrigger>
            <TooltipContent sideOffset={6}>Factor comisión</TooltipContent>
          </Tooltip>
        </TooltipProvider> : trigger}
        <PopoverContent className="commission-popover" align="start" sideOffset={10} collisionPadding={12} aria-labelledby={titleId}>
          <div className="commission-popover-heading">
            <h3 id={titleId}>Factor de comisión{simulated ? ' · Simulación' : ''}</h3>
            <button type="button" className="commission-info" aria-label="Cerrar tabla de comisión" onClick={() => setOpen(false)}><X size={16} aria-hidden="true" /></button>
          </div>
          <div className="commission-current">
            <div><span>Cumplimiento{simulated ? ' simulado' : ' actual'}</span><strong>{current && attainment !== null ? percent(attainment) : 'Sin datos'}</strong></div>
            <div><span>Factor del tramo</span><strong>{current ? `${factor(current.factor)}${current.asterisk ? '*' : ''}` : '—'}</strong></div>
          </div>
          <div className="commission-target">
            <label htmlFor={targetId}>Tu comisión objetivo</label>
            <div><input id={targetId} aria-label={`Comisión objetivo de ${scope}`} type="number" min="0" max="100" step=".01" placeholder="Sin definir" value={target} readOnly={targetPreview !== undefined} onChange={e => {
              if (targetPreview !== undefined) return;
              try { setTarget(e.target.value); } catch { /* optional preference */ }
            }} /><span>%</span></div>
          </div>
          {target.trim() && !validTarget ? <p className="commission-note" role="alert">Ingresa un objetivo entre 0% y 100%.</p> : null}
          {result ? <p className="commission-result">{simulated ? 'Comisión simulada' : 'Comisión obtenida'} <strong>{percent(result.rate)}{result.asterisk ? '*' : ''}</strong><span>{percent(targetValue!)} {factor(result.factor)} = {percent(result.rate)}</span></p> : null}
          {!current ? <p className="commission-note">Selecciona un único trimestre con cuota disponible para conocer el factor actual.</p> : null}
          <table className="commission-table">
            <thead><tr><th scope="col">Cumplimiento</th><th scope="col">Factor</th><th scope="col">{validTarget ? `Con tu objetivo ${percent(tableTarget)}` : 'Ejemplo con 9,09%'}</th></tr></thead>
            <tbody>{COMMISSION_BANDS.map(band => {
              const active = current?.from === band.from;
              return <tr key={band.from} data-current={active} aria-current={active ? 'true' : undefined}>
                <td>{band.from}–{Number.isFinite(band.to) ? band.to : '∞'}%{band.asterisk ? '*' : ''}{active ? <span className="commission-current-label">Actual</span> : null}</td>
                <td>{factor(band.factor)}</td>
                <td>{percent(commissionRate(band.from, tableTarget)!.rate)}{band.asterisk ? '*' : ''}</td>
              </tr>;
            })}</tbody>
          </table>
          {!validTarget ? <p className="commission-note">9,09% es solo un ejemplo. Define tu objetivo para calcular tu porcentaje.</p> : null}
          <p className="commission-note">En un límite exacto se aplica el tramo superior. * Las condiciones de los tramos desde 120% están pendientes de especificar.</p>
          <p className="commission-note">Porcentaje orientativo; no calcula pago monetario. {targetPreview !== undefined ? 'Edita y guarda la comisión base en el resumen.' : 'Tu objetivo se guarda en este navegador para tu cuenta y el comercial seleccionado.'}</p>
        </PopoverContent>
      </Popover>
      {showReportLink && <a className="exec-implementations-link" href={COMMISSIONS_HASH} style={{ fontSize: 10 }} title="Resultados → Comisiones">Ir a ver comisiones <ArrowRight size={11} aria-hidden="true" /></a>}
  </div>;
}
