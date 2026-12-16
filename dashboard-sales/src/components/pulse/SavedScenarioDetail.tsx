import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Pencil } from 'lucide-react';
import { roleOfOwner, type RoleFilter } from '@/lib/owner-roles';
import { SCENARIO_NAME_MAX_LENGTH, scenarioTimingLabel, scenarioTitle, type compareQuotaScenario, type QuotaScenario, type ScenarioNameChange } from '@/lib/quota-scenarios';
import { renameQuotaScenario } from '@/lib/quota-scenarios.functions';

type ScenarioComparison = ReturnType<typeof compareQuotaScenario>;

const money = (value: number) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
}).format(value);
const deviationFormat = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const completionFormat = new Intl.NumberFormat('es-CL', { style: 'percent', maximumFractionDigits: 1 });

export function scenarioComparisonDisplay(saved: QuotaScenario, compared: ScenarioComparison, role: RoleFilter) {
  const completeScope = compared.available && (role === 'all' || saved.scope.role === role ||
    (saved.scope.owner !== 'team' && roleOfOwner(saved.scope.owner) === role));
  const comparisonAvailable = completeScope && !compared.awaitingCloseReport;
  const reached = compared.delta >= 0;
  let outcome = 'Resultado del período';
  if (!completeScope) outcome = 'Sin cobertura';
  else if (compared.awaitingCloseReport) outcome = 'Pendiente de informe de cierre';
  else if (compared.finished) outcome = reached ? 'Cumplió la proyección' : 'Quedó bajo la proyección';
  else if (compared.deadlineMonth) outcome = reached ? 'Cumpliendo la proyección' : 'Por debajo de la proyección';
  const sign = compared.delta < 0 ? '−' : compared.delta > 0 ? '+' : '';
  return {
    comparisonAvailable,
    outcome,
    deviation: comparisonAvailable ? sign + deviationFormat.format(Math.abs(compared.delta)) : null,
    tone: comparisonAvailable ? (reached ? 'ok' : compared.finished ? 'bad' : 'warn') : undefined,
    actualAmount: comparisonAvailable ? money(compared.actual) : '—',
    projectedAmount: money(saved.target),
    completion: comparisonAvailable && compared.completion !== null ? completionFormat.format(compared.completion) : '—',
    actualLabel: compared.finished ? 'Real al cierre' : compared.deadlineMonth ? 'Real a hoy' : 'Real del período',
  };
}

export function SavedScenarioDetail({ saved, compared, role, onRenamed }: {
  saved: QuotaScenario;
  compared: ScenarioComparison;
  role: RoleFilter;
  onRenamed?: ((change: ScenarioNameChange) => void) | undefined;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [renameError, setRenameError] = useState('');
  const renameButton = useRef<HTMLButtonElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const restoreRenameFocus = useRef(false);
  useLayoutEffect(() => {
    if (editing) nameInput.current?.focus({ preventScroll: true });
    else if (restoreRenameFocus.current) {
      restoreRenameFocus.current = false;
      renameButton.current?.focus({ preventScroll: true });
    }
  }, [editing]);
  const closeRename = () => {
    setRenameError('');
    restoreRenameFocus.current = true;
    setEditing(false);
  };
  const canRename = !saving && draft.trim() !== (saved.name ?? '');
  const submitRename = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canRename || !onRenamed) return;
    setSaving(true);
    setRenameError('');
    try {
      const change = await renameQuotaScenario({ data: { id: saved.id, name: draft } });
      onRenamed(change);
      closeRename();
    } catch (error) {
      setRenameError(error instanceof Error ? error.message : 'No se pudo cambiar el nombre. Reintenta.');
    } finally {
      setSaving(false);
    }
  };
  const { comparisonAvailable, outcome, deviation, tone, actualAmount, projectedAmount } =
    scenarioComparisonDisplay(saved, compared, role);
  const timing = scenarioTimingLabel(saved);
  const projectedAttainment = saved.quota > 0 ? (saved.target / saved.quota * 100).toFixed(1) + '% de cuota' : 'Sin cuota';
  const actualAttainment = compared.attainment === null ? 'Sin cuota' : compared.attainment.toFixed(1) + '% de cuota';
  const deviationRate = comparisonAvailable && saved.target > 0 ? (compared.delta / saved.target * 100).toFixed(1) + '% · ' : '';

  return (
    <article className="scenario-history-card">
      {onRenamed && <div className="scenario-detail-name">
        {editing ? (
          <form className="scenario-rename-form" onSubmit={event => void submitRename(event)}>
            <label className="scenario-name-field">
              <span>Nombre del escenario <small>(opcional)</small></span>
              <input
                ref={nameInput}
                value={draft}
                onChange={event => setDraft(event.target.value)}
                maxLength={SCENARIO_NAME_MAX_LENGTH}
                placeholder={scenarioTitle({ createdAt: saved.createdAt })}
                readOnly={saving}
              />
            </label>
            {renameError && <p role="alert">{renameError}</p>}
            <div className="scenario-confirm-actions">
              <button type="button" onClick={closeRename} disabled={saving}>Cancelar</button>
              <button type="submit" disabled={!canRename}>{saving ? 'Guardando…' : 'Guardar nombre'}</button>
            </div>
          </form>
        ) : (
          <button ref={renameButton} className="scenario-rename-button" type="button" onClick={() => {
            setDraft(saved.name ?? '');
            setEditing(true);
          }}>
            <Pencil size={13} aria-hidden="true" /> Cambiar nombre
          </button>
        )}
      </div>}
      {timing && <p className="scenario-saved-month">
        Cierre simulado · <strong>{timing}</strong>
        <small>{compared.closedInPlannedPeriod} / {saved.deals.length} negocios con cierre registrado en ese {saved.simulationQuarter ? 'trimestre' : 'mes'}</small>
      </p>}
      <div className="scenario-history-metrics">
        <div><span>Proyectado</span><strong>{projectedAmount}</strong><small>{projectedAttainment}</small></div>
        <div><span>{compared.finished ? 'Resultado al cierre' : 'Resultado al último informe'}</span><strong>{actualAmount}</strong><small>{comparisonAvailable ? actualAttainment : outcome}</small></div>
        <div data-tone={tone}><span>Desviación vs. proyección</span><strong>{deviation ?? '—'}</strong><small>{deviationRate}{outcome}</small></div>
        <div><span>Elegidos ganados</span><strong>{comparisonAvailable ? compared.won : '—'} / {saved.deals.length}</strong><small>Dentro del criterio guardado</small></div>
      </div>
      <details>
        <summary>Ver negocios del escenario · {saved.deals.length}</summary>
        <div className="scenario-saved-baseline">Base guardada {money(saved.baseline)} + selección {money(saved.contribution)} · cuota {money(saved.quota)} · informe de {new Date(saved.reportAt).toLocaleString('es-CL')}</div>
        {compared.rows.map(deal => {
          const planned = scenarioTimingLabel({ simulationMonth: deal.simulatedCloseMonth, simulationQuarter: deal.simulatedCloseQuarter });
          const products = [...new Set((deal.productToHire ?? '').split(';').map(product => product.trim()).filter(Boolean))];
          return (
            <div className="scenario-history-deal" key={deal.id}>
              <div className="min-w-0 [overflow-wrap:anywhere] [@media(max-width:700px)]:col-span-full [.scenario-drawer_&]:col-span-full">
                <a href={deal.url} target="_blank" rel="noreferrer">{deal.name} ↗</a>
                {products.length > 0 && (
                  <ul aria-label="Productos a contratar" role="list" className="mt-1 flex flex-wrap gap-1">
                    {products.map(product => (
                      <li key={product} className="max-w-full rounded-full border border-[var(--line)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] leading-none">
                        {product}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <span>
                {deal.status}
                {planned && <small className="scenario-date-comparison">
                  Simulado: {planned}{deal.actualCloseMonth ? ' · Real: ' + scenarioTimingLabel({ simulationMonth: deal.actualCloseMonth }) : null}
                </small>}
              </span>
              <strong>{money(deal.amountValue + (deal.otfValue || 0) / 12)}</strong>
            </div>
          );
        })}
      </details>
    </article>
  );
}
