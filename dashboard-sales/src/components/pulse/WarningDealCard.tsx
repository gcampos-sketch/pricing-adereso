import { DiioDetail } from './DiioDetail';
import { DiioCase } from './UseCases';
import { ArrowUpRight, ChevronDown, TriangleAlert } from "lucide-react";
import { fastTrackLabels, type OnboardingDeal } from "@/lib/onboarding-deals";
import { DealCardOperations, dealCardFinanceAlerts } from "./DealCardOperations";
import type { DealDTO } from "@/lib/pulse-types";

export function WarningDealCard({ deal, info, owner, age, priority, loading, expanded, onExpand }: {
  deal: DealDTO; info: OnboardingDeal | undefined; owner: string; age: string;
  priority: boolean; loading: boolean; expanded: boolean; onExpand: () => void;
}) {
  const reasons = info?.warningReasons ?? [];
  const alert = info?.ssppAlert?.trim();
  const conversation = info?.warningConversation;
  const delay = info?.warningDelay?.trim();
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
    <section className="warning-card-unblock" aria-label="Detalle del Warning" style={{ overflowWrap: "anywhere" }}>
      <div className="flex flex-wrap items-center gap-2">
        <h4>Motivo del Warning</h4>
        {reasons.length > 0 ? <ul className="development-tags" aria-label="Motivos de Warning">
          {reasons.map(reason => <li key={reason}>{reason}</li>)}
        </ul> : <span className="text-xs">{loading ? "Consultando HubSpot…" : info ? "Sin motivo registrado" : "Motivo sin verificar"}</span>}
      </div>
      {info && <dl>
        <div><dt><strong>Alerta SSPP</strong></dt><dd>{alert || "Sin alerta registrada"}</dd></div>
        {delay && delay !== alert && !reasons.includes(delay) && <div><dt>Motivo de retraso</dt><dd>{delay}</dd></div>}
        <div><dt>Última conversación en Warning{conversation?.date && <> · <time dateTime={conversation.date}>{conversation.date.slice(0, 10).split("-").reverse().join("/")}</time></>}</dt>
          <dd>{conversation?.text || "Sin conversación registrada"}</dd>
        </div>
      </dl>}
      {financeAlerts.length > 0 && <div className="deal-card-finance-alerts">
        <ul className="development-tags" aria-label="Alertas de Finanzas">{financeAlerts.map(alert => <li key={alert}>{alert}</li>)}</ul>
      </div>}
    </section>
    <DealCardOperations billing={info} contact={info?.warningContact} portal={info?.portal} portalNotes={info?.portalNotes}
      dealUrl={deal.url} loadingBilling={loading} loadingContact={loading}
      fallbackFinanceAlert={deal.financeAlert} financePromoted={financeAlerts.length > 0} />
    <button type="button" className="warning-card-details" aria-expanded={expanded} onClick={onExpand}>
      Historial y detalles <ChevronDown size={16} aria-hidden="true" />
    </button>
  </div>;
}
