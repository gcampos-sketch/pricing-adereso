import { ArrowUpRight, ChevronDown, ListChecks, TriangleAlert } from "lucide-react";
import { fastTrackLabels, warningUnblockDetails, type OnboardingDeal } from "@/lib/onboarding-deals";
import { DealCardOperations, dealCardFinanceAlerts } from "./DealCardOperations";
import type { DealDTO } from "@/lib/pulse-types";

const conversationDate = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeZone: "UTC" });

export function WarningDealCard({ deal, info, owner, age, priority, loading, expanded, onExpand }: {
  deal: DealDTO; info: OnboardingDeal | undefined; owner: string; age: string;
  priority: boolean; loading: boolean; expanded: boolean; onExpand: () => void;
}) {
  const evidence = info && warningUnblockDetails(info);
  const reasons = info?.warningReasons ?? [];
  const reasonNote = info?.warningDelay || info?.ssppAlert;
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
    </div>
    {info?.fastTrack && <p className="development-stage">Candidato E8 · {fastTrackLabels[info.fastTrack.kind]}</p>}
    <section className="warning-card-reason">
      <h4>Motivo del Warning</h4>
      {reasons.length > 0 && <ul className="development-tags" aria-label="Motivos registrados">
        {reasons.map(reason => <li key={reason}>{reason}</li>)}
      </ul>}
      {reasonNote && !reasons.includes(reasonNote) && <p>{reasonNote}</p>}
      {!reasons.length && !reasonNote && <p>{loading ? "Consultando HubSpot…" : info ? "Sin motivo registrado" : "Motivo sin verificar"}</p>}
    </section>
    <section className="warning-card-unblock">
      <h4><ListChecks size={17} aria-hidden="true" />Qué falta para desbloquear</h4>
      {evidence?.nextParty && <p className="warning-card-party">Depende de <strong>{evidence.nextParty}</strong></p>}
      {evidence?.recorded.length ? <dl>
        {evidence.recorded.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl> : evidence?.suggested.length ? <>
        <p className="warning-card-party">Paso sugerido según el motivo</p>
        <ul className="warning-card-suggestions">{evidence.suggested.map(text => <li key={text}>{text}</li>)}</ul>
      </> : <p>{loading ? "Consultando pendientes…" : info ? "Sin un paso de desbloqueo registrado." : "Pendientes sin verificar."}</p>}
      {financeAlerts.length > 0 && <div className="deal-card-finance-alerts">
        <span>Alerta de Finanzas</span>
        <ul className="development-tags">{financeAlerts.map(alert => <li key={alert}>{alert}</li>)}</ul>
      </div>}
    </section>
    <DealCardOperations billing={info} contact={info?.warningContact} portal={info?.portal} portalNotes={info?.portalNotes}
      loadingContact={loading} fallbackFinanceAlert={deal.financeAlert} financePromoted={financeAlerts.length > 0} />
    {info?.warningConversation && <section className="warning-card-reason warning-card-conversation">
      <h4>Última conversación en Warning · <time dateTime={info.warningConversation.date}>{conversationDate.format(new Date(info.warningConversation.date))}</time></h4>
      <p>{info.warningConversation.text}</p>
    </section>}
    <button type="button" className="warning-card-details" aria-expanded={expanded} onClick={onExpand}>
      Historial y detalles <ChevronDown size={16} aria-hidden="true" />
    </button>
  </div>;
}
