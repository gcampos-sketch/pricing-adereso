import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, CheckCircle2, CircleX, CircleHelp } from "lucide-react";
import { MARCHA_BLANCA_STAGE, WON_STAGES } from "@/lib/commercial-outcomes";
import { classifyQuotaDeal } from "@/lib/quota-eligibility";
import type { DealDTO } from "@/lib/pulse-types";
import { commissionGroups, commissionMilestones, evaluateCommission, shouldTrackServiceCommission, commissionSummary, commissionDetailTotals, estimatedCommissionArr, commissionNumber, validCommissionTarget, type CommissionBases } from "@/lib/won-commission";
import { useVerifiedCommissionArr, useCommissionTarget, useCommissionTargets } from "@/hooks/use-commission-preference";
import { CommissionDealAmount, CommissionOutlook, ContractTotals, commissionQuarter, CommissionHeadline, currencyAmount, eligibilityConfirmed } from "./CommissionOutlook";
import { CopySectionButton } from "./CopyControls";
import { ReportTitleScope } from "./ReportTitleScope";
import type { RoleFilter } from "@/lib/owner-roles";
import "./WonCommission.css";

type Group = (typeof commissionGroups)[number]["key"];
const readiness = [
  { key: "ready", label: "3 hitos cumplidos" },
  { key: "pending", label: "Por comisionar" },
  { key: "total", label: "Todos los negocios" },
] as const;
type Selection = { stage?: string; group?: Group; readiness?: (typeof readiness)[number]["key"]; ownerId?: string; quarter?: string };
const sameSelection = (a: Selection | null, b: Selection) => !!a && a.stage === b.stage && a.group === b.group &&
  a.readiness === b.readiness && a.ownerId === b.ownerId && a.quarter === b.quarter;
const serviceDateFormat = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeZone: "UTC" });

export function WonCommission({ deals, earlierDeals = [], period, owner, commissionBases, ownerId, selectedPeriods, role }: {
  deals: DealDTO[];
  earlierDeals?: DealDTO[];
  period: string;
  owner?: string;
  commissionBases: CommissionBases;
  ownerId: string;
  selectedPeriods: string[];
  role: RoleFilter;
}) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const detail = useRef<HTMLElement>(null);
  const [includeEarlier, setIncludeEarlier] = useState(false);
  const previous = earlierDeals.filter(deal => classifyQuotaDeal(deal).counts && evaluateCommission(deal.commissionEvidence).group !== "ready" && !deals.some(current => current.id === deal.id));
  const activeDeals = includeEarlier ? [...deals, ...previous] : deals;
  const { amounts, save } = useVerifiedCommissionArr(activeDeals.map(deal => deal.id));
  const [draft, setDraft] = useState<string | null>(null);
  const [savedTarget] = useCommissionTarget(ownerId);
  const targets = useCommissionTargets([...new Set(activeDeals.map(deal => deal.ownerId).filter(Boolean))]);
  const target = draft ?? savedTarget;
  const preview = validCommissionTarget(target) ? commissionNumber(target) : null;
  useEffect(() => {
    if (selection)
      detail.current?.scrollIntoView({ block: "nearest" });
  }, [selection]);
  const excludedDeals = activeDeals.filter(deal => !classifyQuotaDeal(deal).counts);
  const rows = activeDeals.filter(deal => classifyQuotaDeal(deal).counts)
    .map(deal => ({ deal, ...evaluateCommission(deal.commissionEvidence) }))
    .sort((a, b) => a.unlockedWeight - b.unlockedWeight || a.progress - b.progress || b.deal.closeDateValue.localeCompare(a.deal.closeDateValue));
  const stages = new Map([...WON_STAGES].map(stage => [stage, rows.filter(({ deal }) => deal.stageId === stage)]));
  const outlookRows = rows;
  const ready = outlookRows.filter(row => row.group === "ready");
  const pending = outlookRows.filter(row => row.group !== "ready");
  const readinessRows = { ready, pending, total: outlookRows };

  const serviceRows = rows.filter(({ deal, group }) => shouldTrackServiceCommission(deal, group))
    .map(({ deal }) => deal)
    .sort((a, b) => (b.serviceStartDate ?? "").localeCompare(a.serviceStartDate ?? "") || a.name.localeCompare(b.name, "es"));
  const selectedRows = selection ? rows.filter(row =>
    (!selection.stage || row.deal.stageId === selection.stage) &&
    (!selection.group || row.group === selection.group) &&
    (selection.ownerId === undefined || row.deal.ownerId === selection.ownerId) &&
    (selection.quarter === undefined || commissionQuarter(row.deal) === selection.quarter) &&
    (!selection.readiness || selection.readiness === "total" || (row.group === "ready") === (selection.readiness === "ready")),
  ) : rows;
  const detailRows = selectedRows.map(row => {
    const { deal, unlockedWeight } = row;
    const rate = deal.ownerId ? ownerId !== "team" && ownerId === deal.ownerId ? preview : targets[deal.ownerId] ?? null : null;
    const eligible = eligibilityConfirmed(deal);
    const summary = commissionSummary([{ ...estimatedCommissionArr(deal.commissionFinancials, amounts.get(deal.id)), unlockedWeight, eligibilityConfirmed: eligible }],
      commissionBases[commissionQuarter(deal)]?.[deal.ownerId]?.attainment ?? null, rate);
    return { ...row, summary, eligible };
  });
  const totals = commissionDetailTotals(detailRows.map(row => row.summary));
  const money = (amount: number | null) => amount === null ? "—" : currencyAmount(amount);
  const selectedLabel = selection && [
    selection.stage && stages.get(selection.stage)?.[0]?.deal.stageFull,
    selection.group && commissionGroups.find(item => item.key === selection.group)?.label,
    selection.quarter !== undefined && selectedRows[0]?.deal.owner,
    selection.quarter,
    selection.readiness && readiness.find(item => item.key === selection.readiness)?.label,
  ].filter(Boolean).join(" · ");

  function select(next: Selection) {
    setSelection(current => sameSelection(current, next) ? null : next);
  }

  function countButton(count: number, next: Selection, label: string) {
    return count ? (
      <button type="button" className="cell-button" onClick={() => select(next)}
        aria-label={`${label}, ${count} deals`}
        aria-pressed={sameSelection(selection, next)}>
        {count}
      </button>
    ) : <span>0</span>;
  }

  return (
    <section className="won-commission">
      <header className="pulse-section-head" data-section-head="">
        <div>
          <h2 className="pulse-h2">Comisiones <ReportTitleScope period={period} owner={owner} /></h2>
          <p className="pulse-section-context">
            Primer MRR pagado (15%) habilita el pago: Solución suma 5% y contrato firmado de 12 meses o más suma 80%. Sin primer pago, 0% desbloqueado. No acredita una comisión ya liquidada.
          </p>
        </div>
        <CopySectionButton />
      </header>

      <CommissionHeadline rows={deals.filter(deal => classifyQuotaDeal(deal).counts).map(deal => ({ deal, ...evaluateCommission(deal.commissionEvidence) }))} amounts={amounts} bases={commissionBases} ownerId={ownerId} owner={owner} periods={selectedPeriods} role={role} draft={draft} setDraft={setDraft} />
      <label className="commission-earlier"><input type="checkbox" checked={includeEarlier} onChange={event => {setIncludeEarlier(event.target.checked); setSelection(null);}} /> Incluir pendientes de períodos anteriores ({previous.length})</label>
      <div className="commission-detail-filters" role="group" aria-label="Filtrar detalle por hitos">
        {[readiness[2], readiness[0], readiness[1]].map(({ key, label }) => (
          <button key={key} type="button" onClick={() => select({ readiness: key })}
            aria-pressed={key === "total" ? !selection || selection.readiness === "total" && selection.ownerId === undefined : selection?.readiness === key && selection.ownerId === undefined}
            disabled={!readinessRows[key].length}>{label} <strong>{readinessRows[key].length}</strong></button>
        ))}
      </div>
      {excludedDeals.length > 0 && <details className="won-operations">
        <summary>{excludedDeals.length} negocios fuera de la base de cuota · tratamiento de comisión por validar <ChevronDown size={16}/></summary>
        <ul>{excludedDeals.map(deal => <li key={deal.id}><a href={deal.url} target="_blank" rel="noreferrer">{deal.name}</a> · {classifyQuotaDeal(deal).reason}</li>)}</ul>
      </details>}
      {rows.some(({ deal }) => !deal.commissionEvidence) && (
        <p className="pulse-section-context" role="status">
          Este informe se generó antes de incorporar los hitos. Actualízalo para consultar los estados.
        </p>
      )}

      {!rows.length && <p className="empty-state">Sin negocios en la base de cuota para este corte.</p>}
      {rows.length > 0 && (
        <section ref={detail} className="won-commission-detail" aria-label="Detalle por deal">
          <header className="pulse-section-head">
            <div>
              <h3 className="pulse-h3">{selectedLabel || "Detalle por negocio"}</h3>
              <p className="pulse-section-context">{selectedRows.length} deals · hitos registrados en HubSpot</p>
            </div>
            {selection && <button type="button" className="cell-button" onClick={() => setSelection(null)}>Ver todos</button>}
          </header>
          <div className="table-wrap">
            <table className="pulse-table commission-deal-table">
              <thead><tr>
                <th scope="col">Deal</th>
                {commissionMilestones.map(({ key, label, weight }) => (
                  <th scope="col" key={key} data-payment-gate={key === "firstMrr" ? "true" : undefined}>{label}<small>{weight}%{key === "firstMrr" ? " · condición de pago" : ""}</small></th>
                ))}
                <th scope="col" className="commission-money">ARR</th>
                <th scope="col" className="commission-money">Comisión estimada</th>
              </tr></thead>
              <tbody>
                {detailRows.map(({ deal, states, summary, eligible }) => (
                  <tr key={deal.id}>
                    <th scope="row">
                      <a href={deal.url} target="_blank" rel="noreferrer">{deal.name} <ArrowUpRight size={13} aria-hidden="true" /></a>
                      <small>{deal.stageFull} · {deal.owner} · {commissionQuarter(deal)}</small>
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
                      <strong>{money(summary.potential)}</strong>
                      <small>Desbloqueada: <span className="commission-money-value">{money(summary.unlocked)}</span></small>
                      {!eligible && <small>Elegibilidad por validar</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr>
                <th scope="row" colSpan={4}>Total · {selectedRows.length} negocios</th>
                <td className="commission-money"><strong>{money(totals.base.value)}</strong>{totals.base.missing > 0 && <small>{totals.base.missing} sin ARR</small>}</td>
                <td className="commission-money"><strong>{money(totals.potential.value)}</strong>{totals.potential.missing > 0 && <small>{totals.potential.missing} sin cálculo</small>}<small>Desbloqueada: <span className="commission-money-value">{money(totals.unlocked.value)}</span></small></td>
              </tr></tfoot>
            </table>
          </div>
        </section>
      )}
      <details className="won-operations"><summary>Desglose por etapa y previsión de comisión <ChevronDown size={16}/></summary>
      <div className="won-commission-overview" aria-label="Valor total de contratos">
        {readiness.map(({ key, label }) => (
          <button key={key} type="button" onClick={() => select({ readiness: key })}
            data-ready={key === "ready"} aria-pressed={selection?.readiness === key && selection.ownerId === undefined}
            disabled={!readinessRows[key].length}>
            <span>{label} · TCV</span><ContractTotals rows={readinessRows[key]} />
          </button>
        ))}
      </div>
      <p className="pulse-section-context">Valor de contrato (TCV), no importe de comisión.</p>
      {rows.length ? (
        <>
          <h3 className="pulse-h3">Etapa actual y estado para comisionar</h3>
          <div className="table-wrap">
            <table className="pulse-table">
              <thead><tr>
                <th scope="col">Etapa actual</th>
                <th scope="col">Ganados</th>
                {commissionGroups.map(({ key, label }) => <th scope="col" key={key}>{label}</th>)}
              </tr></thead>
              <tbody>
                {[...stages].map(([stage, stageRows]) => {
                  if (!stageRows.length && stage !== MARCHA_BLANCA_STAGE) return null;
                  const label = stage === MARCHA_BLANCA_STAGE ? "7. Marcha blanca" : stageRows[0]!.deal.stageFull;
                  return <tr key={stage}>
                    <th scope="row">{label}</th>
                    <td>{countButton(stageRows.length, { stage }, label)}</td>
                    {commissionGroups.map(({ key, label: groupLabel }) => (
                      <td key={key}>{countButton(stageRows.filter(row => row.group === key).length,
                        { stage, group: key }, `${label} · ${groupLabel}`)}</td>
                    ))}
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : <p className="empty-state">Sin deals ganados en este corte.</p>}

      {outlookRows.length > 0 && <CommissionOutlook rows={outlookRows} amounts={amounts} attainmentByQuarter={Object.fromEntries(Object.entries(commissionBases).map(([period, owners]) => [period, Object.fromEntries(Object.entries(owners).map(([id, basis]) => [id, basis.attainment]))]))}
        onShowDeals={(ownerId, quarter) => select({ ownerId, quarter, readiness: "total" })} />}
      </details>
      <section className="won-commission-detail" aria-labelledby="won-commission-service-title">
        <h3 id="won-commission-service-title" className="pulse-h3">Inicio de servicio y comisión</h3>
        <p className="pulse-section-context">Negocios de la selección con los tres hitos cumplidos que tienen fecha de inicio registrada o están en etapa 8.</p>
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
