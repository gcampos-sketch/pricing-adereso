import { DiioDetail } from './DiioDetail';
import { DiioSource } from './DiioSource';
import { DiioCase } from './UseCases';
import { ArrowUpRight, ChevronDown, ListChecks, TriangleAlert } from "lucide-react";
import { fastTrackLabels, warningUnblockDetails, type OnboardingDeal } from "@/lib/onboarding-deals";
import { DealCardOperations, dealCardFinanceAlerts } from "./DealCardOperations";
import type { DealDTO } from "@/lib/pulse-types";

export function WarningDealCard({ deal, info, owner, age, priority, loading, expanded, onExpand }: {
  deal: DealDTO; info: OnboardingDeal | undefined; owner: string; age: string;
  priority: boolean; loading: boolean; expanded: boolean; onExpand: () => void;
}) {
  const evidence = info && warningUnblockDetails(info);
  const reasons = info?.warningReasons ?? [];
  const reasonNote = info?.warningDelay || info?.ssppAlert;
  const recorded = evidence?.recorded ?? [];
  const fromMeeting = (label: string) => recorded.some(item => item.label === label && label !== 'Próximo paso · HubSpot');
  const suggested = evidence?.suggested ?? [];
  const first = recorded[0] ?? (suggested[0] ? { label: "Paso sugerido", value: suggested[0] } : null);
  const longPending = Boolean(first && first.value.length > 120);
  const extraReason = reasonNote && (reasons.length > 0 || reasonNote.length > 120) && !reasons.includes(reasonNote)
    ? reasonNote : null;
  const extra = [
    ...(longPending && first ? [first] : []),
    ...recorded.slice(1),
    ...suggested.slice(1).map(value => ({ label: "Paso sugerido", value })),
    ...(extraReason ? [{ label: "Contexto del Warning", value: extraReason }] : []),
  ];
  const financeBlock = reasons.includes("Pago setup pendiente")
    || /\b(?:pago|facturaci[oó]n|factura|saldo|cobro|deuda|otf|mrr)\b/i.test(info?.warningUnblock?.blocker ?? "");
  const financeAlerts = financeBlock ? dealCardFinanceAlerts(info, deal.financeAlert) : [];
  return <div className="warning-card-content">
    <div className="warning-card-status">
      <span className="development-status"><TriangleAlert size={15} aria-hidden="true" />{priority ? "Requiere acción" : "Warning"}</span>
      {info?.age != null && <span className="development-stage">{age} en Warning</span>}
    </div>
    <div className="development-identity">
      <h3><a href={deal.url} target="_blank" rel="noreferrer">{deal.name} <ArrowUpRight size={15} aria-hidden="true" />
        <span className="sr-only"> · Abrir en HubSpot</span></a></h3>
      <p>{[owner === "—" ? null : owner, info?.kind].filter(Boolean).join(" · ")}</p>
      {info?.fastTrack && <p className="development-stage">Candidato E8 · {fastTrackLabels[info.fastTrack.kind]}</p>}
      <DiioCase deal={deal} /><DiioDetail id={deal.id} name={deal.name} />
    </div>
    <section className="warning-card-reason">
      {reasons.length > 0 ? <ul className="development-tags" aria-label="Motivos de Warning">
        {reasons.map(reason => <li key={reason}>{reason}</li>)}
      </ul> : reasonNote ? <p className={extraReason ? "development-reason-preview" : undefined}>{reasonNote}</p>
        : <p>{loading ? "Consultando HubSpot…" : info ? "Sin motivo registrado" : "Motivo sin verificar"}</p>}
    </section>
    <section className="warning-card-unblock">
      <div className="warning-card-unblock-head">
        <h4><ListChecks size={16} aria-hidden="true" />Qué falta para desbloquear</h4>
        {evidence?.nextParty && <span className="warning-card-party" title="Responsable del próximo avance">{evidence.nextParty}<DiioSource /></span>}
      </div>
      {first ? <dl>
        <div><dt>{first.label}{fromMeeting(first.label) && <DiioSource />}</dt><dd className={longPending ? "development-reason-preview" : undefined}>{first.value}</dd></div>
      </dl> : <p>{loading ? "Consultando pendientes…" : info ? "Sin paso registrado" : "Pendientes sin verificar"}</p>}
      {financeAlerts.length > 0 && <div className="deal-card-finance-alerts">
        <ul className="development-tags" aria-label="Alertas de Finanzas">{financeAlerts.map(alert => <li key={alert}>{alert}</li>)}</ul>
      </div>}
      {extra.length > 0 && <details className="warning-card-pending">
        <summary>Ver {longPending || extraReason ? "pendientes y contexto" : "más pendientes"} <ChevronDown size={14} aria-hidden="true" /></summary>
        <dl>{extra.map(({ label, value }) => <div key={label + value}><dt>{label}{fromMeeting(label) && <DiioSource />}</dt><dd>{value}</dd></div>)}</dl>
      </details>}
    </section>
    <DealCardOperations billing={info} contact={info?.warningContact} portal={info?.portal} portalNotes={info?.portalNotes}
      dealUrl={deal.url} loadingBilling={loading} loadingContact={loading}
      fallbackFinanceAlert={deal.financeAlert} financePromoted={financeAlerts.length > 0} />
    <button type="button" className="warning-card-details" aria-expanded={expanded} onClick={onExpand}>
      Historial y detalles <ChevronDown size={16} aria-hidden="true" />
    </button>
  </div>;
}
