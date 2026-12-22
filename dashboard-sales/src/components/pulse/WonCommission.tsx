import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ArrowUpRight, ChevronDown, CheckCircle2, CircleX, CircleHelp } from "lucide-react";
import { classifyQuotaDeal } from "@/lib/quota-eligibility";
import type { DealDTO, StageJourney } from "@/lib/pulse-types";
import { commissionMilestones, evaluateCommission, shouldTrackServiceCommission, commissionSummary, commissionDetailTotals, estimatedCommissionArr, commissionNumber, validCommissionTarget, commissionReadiness, commissionContractOnlyTotals, commissionStatusTotals, commissionHistoryDeals, defaultCommissionPeriod, commissionPeriodYear, commissionPeriodQuarter, commissionPeriodYears, commissionPeriodScope, commissionAttribution, type CommissionBases } from "@/lib/won-commission";
import { useVerifiedCommissionArr, useCommissionTarget, useCommissionTargets, useCommissionPayments } from "@/hooks/use-commission-preference";
import { CommissionDealAmount, CommissionOutlook, CommissionHeadline, currencyAmount, eligibilityConfirmed, formatCommissionFactor } from "./CommissionOutlook";
import type { RoleFilter } from "@/lib/owner-roles";
import "./WonCommission.css";

const readiness = [
  { key: "pending", label: "Por comisionar" },
  { key: "ready", label: "Listos para comisionar" },
  { key: "total", label: "Todos" },
  { key: "paid", label: "Comisionados" },
] as const;
type Readiness = (typeof readiness)[number]["key"];
const quickFilters = [
  { key: "firstMrr", label: "Primer MRR pendiente" },
  { key: "contract", label: "Contrato pendiente" },
  { key: "validation", label: "Datos por validar" },
] as const;
type QuickFilter = (typeof quickFilters)[number]["key"];
const serviceDateFormat = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeZone: "UTC" });

type CommissionColumn = "deal" | (typeof commissionMilestones)[number]["key"] | "arr" | "estimate" | "paid";
type CommissionSort = { column: CommissionColumn; direction: "ascending" | "descending" };
const milestoneOrder = { Pendiente: 0, Cumple: 1, "Sin dato": null, "Por verificar": null };
const dealNameOrder = new Intl.Collator("es-CL", { sensitivity: "base", numeric: true });

function compareCommissionValues(a: string | number | null, b: string | number | null, direction: CommissionSort["direction"]) {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  const difference = typeof a === "number" && typeof b === "number" ? a - b : dealNameOrder.compare(String(a), String(b));
  return direction === "ascending" ? difference : -difference;
}

export function WonCommission({ deals, owner, commissionBases, ownerId, stageJourneys, role }: {
  deals: DealDTO[];
  owner?: string;
  commissionBases: CommissionBases;
  ownerId: string;
  stageJourneys: readonly StageJourney[];
  role: RoleFilter;
}) {
  const [periodFilter, setPeriodFilter] = useState(() => defaultCommissionPeriod(Date.now()));
  const [selection, setSelection] = useState<Readiness>("pending");
  const [quickFilter, setQuickFilter] = useState<QuickFilter | null>(null);
  const [sort, setSort] = useState<CommissionSort | null>(null);
  const [paymentError, setPaymentError] = useState("");
  const { payments, save: savePayment } = useCommissionPayments(deals);
  const activeDeals = commissionHistoryDeals(deals, ownerId, new Set([...payments].filter(([, payment]) => payment).map(([id]) => id)));
  const { amounts, save } = useVerifiedCommissionArr(activeDeals.map(deal => deal.id));
  const [draft, setDraft] = useState<string | null>(null);
  const [savedTarget] = useCommissionTarget(ownerId);
  const targets = useCommissionTargets([...new Set(activeDeals.map(deal => deal.ownerId).filter(Boolean))]);
  const target = draft ?? savedTarget;
  const preview = validCommissionTarget(target) ? commissionNumber(target) : null;
  const stageDates = new Map(stageJourneys.map(({ deal, entered }) => [deal.id, commissionAttribution(entered)]));
  const scope = commissionPeriodScope(periodFilter);
  const inQuarter = scope.matches;
  const excludedDeals = activeDeals.filter(deal => inQuarter((stageDates.get(deal.id)?.period ?? "")) &&
    !classifyQuotaDeal(deal).counts && !payments.get(deal.id));
  const history = activeDeals.filter(deal => classifyQuotaDeal(deal).counts || payments.get(deal.id))
    .map(deal => {
      const assessment = evaluateCommission(deal.commissionEvidence);
      const payment = payments.get(deal.id) ?? null;
      const attribution = stageDates.get(deal.id) ?? null;
      const period = attribution?.period ?? "";
      return { deal, attribution, period, ...assessment, payment, status: commissionReadiness(assessment.group, payment) };
    })
    .sort((a, b) => a.unlockedWeight - b.unlockedWeight || a.progress - b.progress || a.deal.closeDateValue.localeCompare(b.deal.closeDateValue));
  const quotaPeriods = Object.keys(commissionBases).filter(period =>
    ownerId === "team" || (commissionBases[period]?.[ownerId]?.quota ?? 0) > 0);
  const years = commissionPeriodYears([...quotaPeriods, ...activeDeals.map(deal => (stageDates.get(deal.id)?.period ?? ""))], Date.now(), periodFilter.year);
  const rows = history.filter(row => inQuarter(row.period));
  const outlookRows = rows.filter(row => row.status !== "paid");
  const serviceRows = rows.filter(({ deal, group }) => shouldTrackServiceCommission(deal, group))
    .map(({ deal }) => deal)
    .sort((a, b) => (b.serviceStartDate ?? "").localeCompare(a.serviceStartDate ?? "") || a.name.localeCompare(b.name, "es"));
  const pricedRows = rows.map(row => {
    const { deal, period, unlockedWeight } = row;
    const rate = deal.ownerId ? ownerId !== "team" && ownerId === deal.ownerId ? preview : targets[deal.ownerId] ?? null : null;
    const eligible = eligibilityConfirmed(deal);
    const summary = commissionSummary([{ ...estimatedCommissionArr(deal.commissionFinancials, amounts.get(deal.id)), unlockedWeight, eligibilityConfirmed: eligible }],
      commissionBases[period]?.[deal.ownerId]?.attainment ?? null, rate);
    return { ...row, summary, eligible, estimate: row.payment ? row.payment.estimatedAmount : summary.potential };
  });
  const readinessRows = {
    pending: pricedRows.filter(row => row.status === "pending"),
    ready: pricedRows.filter(row => row.status === "ready"),
    total: pricedRows,
    paid: pricedRows.filter(row => row.status === "paid"),
  };
  const statusTotals = commissionStatusTotals(pricedRows);
  const contractOnlyTotals = commissionContractOnlyTotals(pricedRows);
  const selectedRows = readinessRows[selection];
  const matchesQuickFilter = (row: typeof selectedRows[number], filter: QuickFilter) => {
    if (row.payment) return false;
    if (filter !== "validation") return row.states[filter] === "Pendiente";
    return !row.eligible || row.estimate === null ||
      Object.values(row.states).some(state => state === "Sin dato" || state === "Por verificar");
  };
  const detailRows = quickFilter
    ? selectedRows.filter(row => matchesQuickFilter(row, quickFilter))
    : [...selectedRows];
  const activeSort = selection === "pending" && sort?.column === "paid" ? null : sort;
  const sortValue = (row: typeof detailRows[number], column: CommissionColumn) => {
    switch (column) {
      case "deal": return row.deal.name;
      case "arr": return row.summary.base;
      case "estimate": return row.estimate;
      case "paid": return row.status === "pending" ? null : Number(Boolean(row.payment));
      default: return milestoneOrder[row.states[column]];
    }
  };
  if (activeSort) {
    const { column, direction } = activeSort;
    detailRows.sort((a, b) => compareCommissionValues(sortValue(a, column), sortValue(b, column), direction));
  }
  const totals = commissionDetailTotals(detailRows.map(row => row.payment ? {
    base: row.summary.base, potential: row.payment.estimatedAmount, unlocked: row.payment.estimatedAmount,
  } : row.summary));
  const money = (amount: number | null) => amount === null ? "—" : currencyAmount(amount);
  function selectYear(next: string) {
    setPeriodFilter(current => commissionPeriodYear(current, next, Date.now()));
    setQuickFilter(null);
  }
  function selectQuarter(next: string) {
    setPeriodFilter(current => commissionPeriodQuarter(current, next));
    setQuickFilter(null);
  }

  function selectReadiness(next: Readiness) {
    if (next === selection) return;
    setSelection(next);
    setQuickFilter(null);
  }

  function sortHeader(column: CommissionColumn, label: string, options?: { className?: string; hint?: string }) {
    const direction = activeSort?.column === column ? activeSort.direction : undefined;
    const Icon = direction === "ascending" ? ArrowUp : direction === "descending" ? ArrowDown : ArrowUpDown;
    return (
      <th key={column} scope="col" className={options?.className} aria-sort={direction}
        data-payment-gate={column === "firstMrr" ? "true" : undefined}>
        <button type="button"
          className="inline-flex w-full cursor-pointer items-center gap-1.5 rounded-sm text-left hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
          onClick={() => setSort({ column, direction: direction === "ascending" ? "descending" : "ascending" })}>
          <span>{label}</span>
          <Icon size={13} className={direction ? "shrink-0" : "shrink-0 opacity-50"} aria-hidden="true" />
        </button>
        {options?.hint && <small>{options.hint}</small>}
      </th>
    );
  }

  function togglePaid(row: typeof detailRows[number]) {
    if (!row.payment && row.status !== "ready") return;
    try {
      // Freeze the displayed estimate at manual marking; it is not a Finance receipt.
      savePayment(row.deal, row.payment ? null : { markedAt: new Date().toISOString(), estimatedAmount: row.eligible ? row.summary.unlocked : null });
      setPaymentError("");
    } catch { setPaymentError("No se pudo guardar el estado en este navegador."); }
  }

  return (
    <section className="won-commission" aria-labelledby="commission-page-title">
      <header className="commission-page-heading">
        <h1 className="pulse-h1" id="commission-page-title">Comisiones{owner ? ` · ${owner}` : " · Equipo"}</h1>
      </header>

      <div className="commission-period-filters" role="group" aria-label="Periodo de comisión según fecha de entrada a 6.2, 7 u 8">
        <label>Año
          <select value={periodFilter.year} onChange={event => selectYear(event.target.value)}>
            <option value="all">Todos los años</option>
            {years.map(year => <option key={year} value={year}>{year}</option>)}
          </select>
        </label>
        <label>Trimestre
          <select value={periodFilter.quarter} onChange={event => selectQuarter(event.target.value)}>
            <option value="all">Todos los Q</option>
            {periodFilter.year !== "all" && ["1", "2", "3", "4"].map(q => <option key={q} value={q}>Q{q}</option>)}
            <option value="unknown">Sin fecha de atribución</option>
          </select>
        </label>
      </div>
      <CommissionHeadline rows={outlookRows} amounts={amounts} bases={commissionBases} ownerId={ownerId} owner={owner}
        periods={scope.quotaPeriods(quotaPeriods)} quarter={scope.quarter} scopePeriod={scope.label} role={role} draft={draft} setDraft={setDraft}
        contractOnlyTotals={contractOnlyTotals} />
      {rows.some(({ deal }) => !deal.commissionEvidence) && (
        <p className="pulse-section-context" role="status">
          Este informe se generó antes de incorporar los hitos. Actualízalo para consultar los estados.
        </p>
      )}
      <section className="won-commission-detail" aria-label="Detalle por deal">
        <header className="pulse-section-head"><h3 className="pulse-h3">Detalle por negocio</h3></header>
        <div className="commission-status-cards" role="group" aria-label="Filtrar detalle por estado de comisión">
          {readiness.map(({ key, label }) => {
            const total = statusTotals[key];
            return <button key={key} type="button" onClick={() => selectReadiness(key)} aria-pressed={selection === key} data-status={key}>
              <span className="commission-status-label">{label}</span>
              <strong className="commission-status-count">{total.count}</strong>
              <span className="commission-status-amount">{money(total.amount)}</span>
              {total.missing > 0 && <small>{total.amount !== null ? "Parcial · " : ""}{total.missing} sin {key === "paid" ? "monto" : "cálculo"}</small>}
            </button>;
          })}
        </div>
          {selection !== "paid" && selectedRows.length > 0 && (
            <div className="commission-detail-filters" role="group" aria-label="Filtros rápidos de comisiones">
              {quickFilters.map(({ key, label }) => {
                const count = selectedRows.filter(row => matchesQuickFilter(row, key)).length;
                const active = quickFilter === key;
                return (
                  <button key={key} type="button" aria-pressed={active} disabled={count === 0 && !active}
                    onClick={() => setQuickFilter(active ? null : key)}>
                    {label} <strong>{count}</strong>
                  </button>
                );
              })}
            </div>
          )}
          <p className="pulse-section-context commission-visible-count">{detailRows.length} {detailRows.length === 1 ? "negocio" : "negocios"} · hitos registrados en HubSpot</p>
          {paymentError && <p role="alert" className="pulse-section-context">{paymentError}</p>}
          {!detailRows.length ? <p className="empty-state">No hay negocios en esta vista.</p> : <div className="table-wrap">
            <table className="pulse-table commission-deal-table">
              <thead><tr>
                {sortHeader("deal", "Deal")}
                {commissionMilestones.map(({ key, label, weight }) => sortHeader(key, label, {
                  hint: `${weight}%${key === "firstMrr" ? " · condición de pago" : ""}`,
                }))}
                {sortHeader("arr", "ARR", { className: "commission-money" })}
                {sortHeader("estimate", "Comisión estimada", { className: "commission-money" })}
                {selection !== "pending" && sortHeader("paid", "Comisionado", { className: "commission-paid-cell" })}
              </tr></thead>
              <tbody>
                {detailRows.map(row => { const { deal, attribution, period, states, summary, eligible, payment, status } = row; return (
                  <tr key={deal.id} data-commission-paid={payment ? "true" : undefined}>
                    <th scope="row">
                      <a href={deal.url} target="_blank" rel="noreferrer">{deal.name} <ArrowUpRight size={13} aria-hidden="true" /></a>
                      <small>{deal.stageFull} · {deal.owner}</small>
                      <small className="commission-period-origin">{attribution ? <>
                        <b className="commission-period-badge">{period}</b>
                        <span>Entrada {attribution.stage.slice(1)} · <time dateTime={attribution.date}>{serviceDateFormat.format(new Date(attribution.date))}</time></span>
                        {attribution.stage !== "E6.2" && <span className="commission-fallback-note">Fecha alternativa</span>}
                      </> : <span>Q sin asignar · sin fecha de entrada a 6.2, 7 u 8</span>}</small>
                    </th>
                    {commissionMilestones.map(({ key }) => (
                      <td key={key} data-payment-gate={key === "firstMrr" ? "true" : undefined}>
                        <span className="commission-milestone" data-state={states[key]}>
                          {states[key] === "Cumple" ? <CheckCircle2 size={16}/> : states[key] === "Pendiente" ? <CircleX size={16}/> : <CircleHelp size={16}/>} {states[key] === "Cumple" && key === "firstMrr" ? "OK · pagado" : states[key]}
                        </span>
                        <small>{(key === "contract" ? deal.contractStatus : null) ?? deal.commissionEvidence?.[key]}</small>
                      </td>
                    ))}
                    <td className="commission-money"><CommissionDealAmount deal={deal} arr={amounts.get(deal.id) ?? null} save={value => save(deal.id, value)} /></td>
                    <td className="commission-money">
                      <strong title={!payment && summary.appliedRate !== null ? `Tasa aplicada: ${summary.appliedRate.toLocaleString("es-CL", { maximumFractionDigits: 2 })}% · factor del Q según la fecha de atribución` : undefined}>{money(row.estimate)}</strong>
                      {payment ? <small>Estimación al marcar · {serviceDateFormat.format(new Date(payment.markedAt))}</small> : <small>Desbloqueada: <span className="commission-money-value">{money(summary.unlocked)}</span></small>}
                      {!payment && summary.band && <small>Factor {formatCommissionFactor(summary.band.factor)}{summary.band.asterisk && "*"}</small>}
                      {!eligible && !payment && <small>Elegibilidad por validar</small>}
                    </td>
                    {selection !== "pending" && <td className="commission-paid-cell">{status === "ready" || status === "paid" ?
                      <label className="commission-paid-check"><input type="checkbox" checked={!!payment} onChange={() => togglePaid(row)} aria-label={`${payment ? "Desmarcar" : "Marcar"} comisión pagada de ${deal.name}`} /><span>{payment ? "Pagada" : "Marcar"}</span></label> : <span>—</span>}</td>}
                  </tr>
                ); })}
              </tbody>
              <tfoot><tr>
                <th scope="row">Total · {detailRows.length} {detailRows.length === 1 ? "negocio" : "negocios"}</th>
                <td colSpan={3} aria-hidden="true" />
                <td className="commission-money"><strong>{money(totals.base.value)}</strong>{totals.base.missing > 0 && <small>{totals.base.missing} sin ARR</small>}</td>
                <td className="commission-money"><strong>{money(totals.potential.value)}</strong>{totals.potential.missing > 0 && <small>{totals.potential.missing} sin cálculo</small>}{selection !== "paid" && <small>{selection === "total" ? "Desbloqueada o marcada: " : "Desbloqueada: "}<span className="commission-money-value">{money(totals.unlocked.value)}</span></small>}</td>
                {selection !== "pending" && <td className="commission-paid-cell" />}
              </tr></tfoot>
            </table>
          </div>}
      </section>
      {outlookRows.length > 0 && <details className="won-operations"><summary>Desglose por comercial y trimestre <ChevronDown size={16}/></summary>
        <CommissionOutlook rows={outlookRows} amounts={amounts} attainmentByQuarter={Object.fromEntries(Object.entries(commissionBases).filter(([period]) => inQuarter(period)).map(([period, owners]) => [period, Object.fromEntries(Object.entries(owners).map(([id, basis]) => [id, basis.attainment]))]))} />
      </details>}
      <section className="won-commission-detail" aria-labelledby="won-commission-service-title">
        <h3 id="won-commission-service-title" className="pulse-h3">Inicio de servicio y comisión</h3>
        <p className="pulse-section-context">Negocios de la vista seleccionada con los tres hitos cumplidos que tienen fecha de inicio registrada o están en etapa 8.</p>
        {serviceRows.length ? (
          <div className="table-wrap">
            <table className="pulse-table">
              <caption className="sr-only">{serviceRows.length} {serviceRows.length === 1 ? "negocio" : "negocios"}</caption>
              <thead><tr>
                <th scope="col">Negocio</th>
                <th scope="col">Etapa actual</th>
                <th scope="col">Fecha de inicio registrada</th>
              </tr></thead>
              <tbody>
                {serviceRows.map(deal => <tr key={deal.id}>
                  <th scope="row">
                    <a href={deal.url} target="_blank" rel="noreferrer">{deal.name} <ArrowUpRight size={13} aria-hidden="true" /></a>
                    <small>{deal.owner}</small>
                  </th>
                  <td>{deal.stageFull}</td>
                  <td>{deal.serviceStartDate
                    ? <time dateTime={deal.serviceStartDate}>{serviceDateFormat.format(new Date(`${deal.serviceStartDate}T00:00:00Z`))}</time>
                    : deal.serviceStartDate === null ? "Sin fecha registrada" : "Fecha sin verificar"}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
        ) : <p className="empty-state">Sin negocios que cumplan estas condiciones en este corte.</p>}
      </section>
      <details className="commission-secondary-details">
        <summary>Observaciones y registro de pagos{excludedDeals.length > 0 ? ` · ${excludedDeals.length} fuera de cuota` : ""}<ChevronDown size={14} aria-hidden="true" /></summary>
        <p className="pulse-section-context">Marca los negocios listos cuando hayas recibido la comisión. Registro personal en este navegador; puedes desmarcarlos en Comisionados.</p>
        {excludedDeals.length > 0 && <div>
          <strong>{excludedDeals.length} negocios fuera de la base de cuota · tratamiento de comisión por validar</strong>
          <ul>{excludedDeals.map(deal => <li key={deal.id}><a href={deal.url} target="_blank" rel="noreferrer">{deal.name}</a> · {classifyQuotaDeal(deal).reason}</li>)}</ul>
        </div>}
      </details>
    </section>
  );
}

export function WonOperations({ children }: { children: ReactNode }) {
  return (
    <details className="won-operations">
      <summary>Seguimiento operativo <ChevronDown size={16} aria-hidden="true" /></summary>
      {children}
    </details>
  );
}
