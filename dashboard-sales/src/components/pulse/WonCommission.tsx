import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { MARCHA_BLANCA_STAGE, WON_STAGES } from "@/lib/commercial-outcomes";
import type { DealDTO } from "@/lib/pulse-types";
import { commissionGroups, commissionMilestones, evaluateCommission, shouldTrackServiceCommission } from "@/lib/won-commission";
import { useVerifiedCommissionArr } from "@/hooks/use-commission-preference";
import { CommissionDealAmount, CommissionOutlook, ContractTotals, commissionQuarter } from "./CommissionOutlook";
import { CopySectionButton } from "./CopyControls";
import { ReportTitleScope } from "./ReportTitleScope";
import "./WonCommission.css";

type Group = (typeof commissionGroups)[number]["key"];
const readiness = [
  { key: "ready", label: "Listo para comisionar" },
  { key: "pending", label: "Por comisionar" },
  { key: "total", label: "Valor total de contratos" },
] as const;
type Selection = { stage?: string; group?: Group; readiness?: (typeof readiness)[number]["key"]; ownerId?: string; quarter?: string };
const sameSelection = (a: Selection | null, b: Selection) => !!a && a.stage === b.stage && a.group === b.group &&
  a.readiness === b.readiness && a.ownerId === b.ownerId && a.quarter === b.quarter;
const serviceDateFormat = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeZone: "UTC" });

export function WonCommission({ deals, period, owner, attainmentByQuarter }: {
  deals: DealDTO[];
  period: string;
  owner?: string;
  attainmentByQuarter: Record<string, Record<string, number | null>>;
}) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const detail = useRef<HTMLElement>(null);
  const { amounts, save } = useVerifiedCommissionArr(deals.map(deal => deal.id));
  useEffect(() => {
    if (selection?.readiness || selection?.quarter !== undefined)
      detail.current?.scrollIntoView({ block: "nearest" });
  }, [selection]);
  const rows = deals.map(deal => ({ deal, ...evaluateCommission(deal.commissionEvidence) }));
  const stages = new Map([...WON_STAGES].map(stage => [stage, rows.filter(({ deal }) => deal.stageId === stage)]));
  const outlookRows = rows.filter(({ deal }) => deal.commissionFinancials?.eligible !== false);
  const ready = outlookRows.filter(row => row.group === "ready");
  const pending = outlookRows.filter(row => row.group !== "ready");
  const readinessRows = { ready, pending, total: outlookRows };
  const excluded = rows.length - outlookRows.length;
  const serviceRows = rows.filter(({ deal, group }) => shouldTrackServiceCommission(deal, group))
    .map(({ deal }) => deal)
    .sort((a, b) => (b.serviceStartDate ?? "").localeCompare(a.serviceStartDate ?? "") || a.name.localeCompare(b.name, "es"));
  const selectedRows = selection ? rows.filter(row =>
    (!selection.stage || row.deal.stageId === selection.stage) &&
    (!selection.group || row.group === selection.group) &&
    (selection.ownerId === undefined || row.deal.ownerId === selection.ownerId) &&
    (selection.quarter === undefined || commissionQuarter(row.deal) === selection.quarter) &&
    (!selection.readiness || (row.deal.commissionFinancials?.eligible !== false &&
      (selection.readiness === "total" || (row.group === "ready") === (selection.readiness === "ready")))),
  ) : [];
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
          <h2 className="pulse-h2">Proyectos ganados <ReportTitleScope period={period} owner={owner} /></h2>
          <p className="pulse-section-context">
            Proyecto Solución 5% · Contrato firmado de 12 meses o más 80% · Primer MRR pagado 15%. El primer pago habilita el pago de la comisión.
          </p>
        </div>
        <CopySectionButton />
      </header>

      <div className="won-commission-overview" aria-label="Resumen de comisión">
        {readiness.map(({ key, label }) => (
          <button key={key} type="button" onClick={() => select({ readiness: key })}
            data-ready={key === "ready"} aria-pressed={selection?.readiness === key && selection.ownerId === undefined}
            disabled={!readinessRows[key].length}>
            <span>{label}</span>
            <ContractTotals rows={readinessRows[key]} />
          </button>
        ))}
      </div>
      {excluded > 0 && <p className="pulse-section-context">
        {excluded} {excluded === 1 ? "negocio marcado como no comisionable" : "negocios marcados como no comisionables"} en HubSpot.
      </p>}
      {outlookRows.length > 0 && <CommissionOutlook rows={outlookRows} amounts={amounts} attainmentByQuarter={attainmentByQuarter}
        onShowDeals={(ownerId, quarter) => select({ ownerId, quarter, readiness: "total" })} />}

      {rows.some(({ deal }) => !deal.commissionEvidence) && (
        <p className="pulse-section-context" role="status">
          Este informe se generó antes de incorporar los hitos. Actualízalo para consultar los estados.
        </p>
      )}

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

      {selection && (
        <section ref={detail} className="won-commission-detail" aria-label="Detalle por deal">
          <header className="pulse-section-head">
            <div>
              <h3 className="pulse-h3">{selectedLabel || "Todos los deals ganados"}</h3>
              <p className="pulse-section-context">{selectedRows.length} deals · hitos registrados en HubSpot</p>
            </div>
            <button type="button" className="cell-button" onClick={() => setSelection(null)}>Cerrar detalle</button>
          </header>
          <div className="table-wrap">
            <table className="pulse-table">
              <thead><tr>
                <th scope="col">Deal</th>
                {commissionMilestones.map(({ key, label, weight }) => (
                  <th scope="col" key={key}>{label}<small>{weight}%{key === "firstMrr" ? " · gatillo de pago" : ""}</small></th>
                ))}
                <th scope="col">Avance de hitos</th>
                <th scope="col">Valor de contrato y base</th>
              </tr></thead>
              <tbody>
                {selectedRows.map(({ deal, states, progress }) => (
                  <tr key={deal.id}>
                    <th scope="row">
                      <a href={deal.url} target="_blank" rel="noreferrer">{deal.name} <ArrowUpRight size={13} aria-hidden="true" /></a>
                      <small>{deal.stageFull} · {deal.owner}</small>
                    </th>
                    {commissionMilestones.map(({ key }) => (
                      <td key={key}>
                        <span className="chip" data-tone={states[key] === "Cumple" ? "ok" : states[key] === "Pendiente" ? "warn" : "neutral"}>
                          {states[key]}
                        </span>
                        <small>{(key === "contract" ? deal.contractStatus : null) ?? deal.commissionEvidence?.[key]}</small>
                      </td>
                    ))}
                    <td><strong>{progress}%</strong><small>{states.firstMrr === "Cumple" ? "Gatillo cumplido" : "Pago de comisión sin habilitar"}</small></td>
                    <td><CommissionDealAmount deal={deal} arr={amounts.get(deal.id) ?? null} save={value => save(deal.id, value)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section className="won-commission-detail" aria-labelledby="won-commission-service-title">
        <h3 id="won-commission-service-title" className="pulse-h3">Inicio de servicio y comisión</h3>
        <p className="pulse-section-context">Negocios del período con los tres hitos cumplidos que tienen fecha de inicio registrada o están en etapa 8.</p>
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
