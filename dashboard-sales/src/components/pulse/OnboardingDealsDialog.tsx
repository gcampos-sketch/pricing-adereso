import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, SlidersHorizontal, TriangleAlert } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getOnboardingDeals } from "@/lib/onboarding-deals.functions";
import { compactOnboardingBillingLabel, expectedStartStatus, fastTrackLabels, fiscalLabels, missingWarningReason, onboardingAgeLimits, onboardingAgeStatus, onboardingStage, onboardingWarningAlerts, onboardingWarningContext, type OnboardingDeal, type OnboardingMode, type OnboardingSignal } from "@/lib/onboarding-deals";
import { WARNING_CONTACT, type WarningActivity } from "@/lib/warning-deals";
import { roleOfOwner } from "@/lib/owner-roles";
import type { DealDTO, Drilldown } from "@/lib/pulse-types";
import { DealActionMenu, DealActivityActions, LostDialog, NoteDialog, TaskDialog } from "./DealModal";
import { CopyTextButton } from "./CopyControls";
import { ProductFilter } from "./ProductFilter";
import "./OnboardingDealsDialog.css";

const timezone = "America/Coyhaique";
const dateFormat = new Intl.DateTimeFormat("es-CL", { timeZone: timezone, dateStyle: "medium" });
const calendarFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone });
const dateLabel = (value: string | null) => value ? dateFormat.format(new Date(value.length === 10 ? value + "T12:00:00Z" : value)) : "—";
const dateKey = (value: string) => value.length === 10 ? value : calendarFormat.format(new Date(value));
const compare = (a: string, b: string) => a.localeCompare(b, "es");
const choices = (values: string[]) => [...new Set(values)].sort(compare).map(value => [value, value] as const);
const duration = (days: number | null) => days === null ? "—" : days === 0 ? "Hoy" : days === 1 ? "1 día" : `${days} días`;
const price = (value: number | null, currency: string | null) => value === null ? "—" : currency && /^[A-Z]{3}$/.test(currency)
  ? new Intl.NumberFormat("es-CL", { style: "currency", currency, currencyDisplay: "code" }).format(value)
  : new Intl.NumberFormat("es-CL").format(value);
const signalLabel = (signal: OnboardingSignal | null, fallback: string) => signal ? `${dateLabel(signal.at)} · ${signal.source}` : fallback;
const billingLabel = (status: string | null | undefined, info: OnboardingDeal | undefined) =>
  status ?? (info ? "Sin estado registrado" : "Sin verificar");
type DateField = "enteredE6" | "enteredWarning" | "closeDate" | "enteredRollout" | "expectedStart";
type SingleFilterField = "ownerId" | "pm" | "csm" | "reason";
type TextField = SingleFilterField | "product";
type Order = "priority" | "old" | "new" | TextField;
const blank = "sin-asignar";
const OPERATIVA = "https://app.notion.com/p/31c9c2747df581d98825fcaaff9823b7";
const toolsId = (dealId: string) => `warning-tools-${dealId}`;
const riskLabels = new Set(["Bajo", "Riesgo Fuga", "Churn"]);
const startLabels = { missing: "Sin fecha registrada", overdue: "Fecha vencida", today: "Previsto para hoy", scheduled: "Fecha prevista" };
const ageLabels = { recent: "Reciente", review: "Revisar", priority: "Prioritario" };

function dateOf(info: OnboardingDeal | undefined, field: DateField) {
  if (field === "enteredRollout") return info?.rollout?.enteredAt;
  if (field === "expectedStart") return info?.rollout?.expectedStart;
  return info?.[field];
}
const filterNames: Record<SingleFilterField, string> = { ownerId: "AE/KAM", pm: "PM", csm: "CSM", reason: "Motivo Warning" };

function BillingLine({ label, amount, status }: { label: string; amount: string; status: string }) {
  return <span className="onboarding-billing-line">
    <strong><small>{label}</small> {amount}</strong>
    <small title={status}>{compactOnboardingBillingLabel(status)}</small>
  </span>;
}

function WarningContactRow({ contact, conversation }: {
  contact: WarningActivity;
  conversation?: OnboardingDeal["warningConversation"];
}) {
  const latest = contact.lastExchange;
  const outreach = contact.lastOutreach;
  const days = contact.contactDays;
  return <span className="onboarding-contact">
    <span className="onboarding-contact-line">
      {latest ? <small><strong>Último contacto</strong> {dateLabel(latest.at)} · {latest.source}</small>
        : contact.lastContact ? <small><strong>Último contacto en HubSpot</strong> {dateLabel(contact.lastContact)}</small>
          : <small><strong>{contact.complete ? "Sin intercambio registrado" : "Contacto sin verificar"}</strong></small>}
      {outreach && <small><strong>Última gestión</strong> {dateLabel(outreach.at)} · {outreach.source}</small>}
      {days > 0 && <small data-contact-days={days > 1 ? "continuous" : "recent"}>
        {WARNING_CONTACT[days > 1 ? "continuous" : "recent"]} · {days === 1 ? "1 día con contacto" : `${days} días con contacto`}
      </small>}
      {days === 0 && latest && contact.complete && <small>Sin intercambio reciente en Warning</small>}
      {!contact.complete && <small>Historial parcial</small>}
    </span>
    {conversation && <small className="onboarding-conversation"><strong>{dateLabel(conversation.date)} ·</strong> {conversation.text}</small>}
  </span>;
}

export function OnboardingDealsDialog({ payload, mode, readAt, ownerLabels, onClose, onChanged }: {
  payload: Drilldown; mode: OnboardingMode; readAt: string; ownerLabels: Record<string, string>; onClose: () => void; onChanged: () => void;
}) {
  const warning = mode === "warning";
  const rollout = mode === "rollout";
  const ageLimits = mode === "rollout" ? null : onboardingAgeLimits[mode];
  const filterFields: TextField[] = ["ownerId", "pm", "csm", "product"];
  if (warning) filterFields.push("reason");
  const today = calendarFormat.format(new Date());
  const deals = [...new Map(payload.deals.map(deal => [deal.id, deal])).values()];
  const idsKey = JSON.stringify(deals.map(deal => deal.id).sort());
  const [retry, setRetry] = useState(0);
  const [filters, setFilters] = useState<Partial<Record<SingleFilterField, string>>>({});
  const [products, setProducts] = useState<string[]>([]);
  const [order, setOrder] = useState<Order>(warning ? "priority" : "old");
  const [dateField, setDateField] = useState<DateField>(rollout ? "expectedStart" : warning ? "enteredWarning" : "enteredE6");
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");
  const [onlyAction, setOnlyAction] = useState(false);
  const [reasonCluster, setReasonCluster] = useState<string | null>(null);
  const [onlyFastTrack, setOnlyFastTrack] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [closing, setClosing] = useState<DealDTO | null>(null);
  const [activity, setActivity] = useState<{ kind: "note" | "task"; deal: DealDTO } | null>(null);
  const returnToTools = () => {
    if (!activity) return;
    const id = toolsId(activity.deal.id);
    requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true }));
  };
  const [closed, setClosed] = useState<string[]>([]);
  const trigger = useRef<HTMLElement | null>(null);
  const changingDialog = useRef(false);
  const requestKey = JSON.stringify([idsKey, mode, readAt, retry]);
  const [response, setResponse] = useState<{ key: string; rows: Record<string, OnboardingDeal | null> }>();

  useEffect(() => {
    let cancelled = false;
    const ids: string[] = JSON.parse(idsKey);
    void (async () => {
      const rows: Record<string, OnboardingDeal | null> = {};
      for (let i = 0; i < ids.length; i += 50) {
        try {
          Object.assign(rows, await getOnboardingDeals({ data: { ids: ids.slice(i, i + 50), mode } }));
        } catch {
          // A failed read remains distinct from HubSpot confirming a deal left this stage.
        }
        if (cancelled) return;
      }
      setResponse({ key: requestKey, rows });
    })();
    return () => { cancelled = true; };
  }, [idsKey, requestKey, mode]);

  const result = response?.key === requestKey ? response.rows : undefined;
  const moved = deals.filter(deal => !closed.includes(deal.id) && result?.[deal.id] === null).length;
  const rows = deals.flatMap(deal => {
    const info = result?.[deal.id];
    if (info === null || closed.includes(deal.id)) return [];
    const ownerId = info?.ownerId ?? deal.ownerId;
    const owner = (ownerId && (ownerLabels[ownerId] || (ownerId === deal.ownerId ? deal.owner : `Usuario ${ownerId}`))) || "—";
    const context = !rollout && info ? onboardingWarningContext(info) : null;
    return [{ deal, info, context, ownerId: ownerId || blank, owner }];
  });
  const options: Record<SingleFilterField, ReadonlyArray<readonly [string, string]>> = {
    ownerId: [...new Map(rows.map(row => [row.ownerId, row.owner])).entries()].sort((a, b) => compare(a[1], b[1])),
    pm: choices(rows.flatMap(row => row.info?.pm ? [row.info.pm] : [])),
    csm: choices(rows.flatMap(row => row.info?.csm ? [row.info.csm] : [])),
    reason: choices(rows.flatMap(row => row.info?.warningReasons ?? [])),
  };
  const productOptions = choices(rows.flatMap(row => row.info?.products ?? [])).map(([value, label]) => ({ value, label }));
  function values(row: typeof rows[number], key: TextField): string[] {
    if (key === "ownerId") return [row.ownerId];
    if (key === "product") return row.info?.products ?? [];
    if (key === "reason") return row.info?.warningReasons ?? [];
    return row.info?.[key] ? [row.info[key]] : [];
  }
  function sortValue(row: typeof rows[number]) {
    if (order === "priority") return row.info?.enteredWarning ?? "";
    if (order === "old" || order === "new") return dateOf(row.info, dateField) ?? "";
    if (order === "ownerId") return row.ownerId === blank ? "" : row.owner;
    return [...values(row, order)].sort(compare)[0] ?? "";
  }
  const filtered = rows.filter(row => {
    if (onlyAction && !row.info?.actionable) return false;
    if (products.length && !row.info?.products.some(product => products.includes(product))) return false;
    const day = dateOf(row.info, dateField);
    if ((from || until) && (!day || (from && dateKey(day) < from) || (until && dateKey(day) > until))) return false;
    return Object.entries(filters).every(([key, value]) => !value || values(row, key as TextField).includes(value));
  });
  const reasonCounts = new Map<string, number>();
  if (reasonCluster) reasonCounts.set(reasonCluster, 0);
  for (const row of filtered) {
    if (onlyFastTrack && !row.info?.fastTrack) continue;
    for (const group of row.context?.groups ?? []) {
      if (warning || group !== missingWarningReason) reasonCounts.set(group, (reasonCounts.get(group) ?? 0) + 1);
    }
  }
  const reasonClusters = [...reasonCounts].sort(([a, countA], [b, countB]) => countB - countA || compare(a, b));
  const inReasonCluster = (row: typeof rows[number]) => !reasonCluster || row.context?.groups.includes(reasonCluster);
  const fastTrackCount = filtered.filter(row => row.info?.fastTrack && inReasonCluster(row)).length;
  const visible = filtered.filter(row => inReasonCluster(row) && (!onlyFastTrack || row.info?.fastTrack)).sort((a, b) => {
    if (a.info?.actionable !== b.info?.actionable && order === "priority") {
      return Number(!!b.info?.actionable) - Number(!!a.info?.actionable);
    }
    const first = sortValue(a), second = sortValue(b);
    if (!first || !second) return Number(!first) - Number(!second) || compare(a.deal.name, b.deal.name);
    return (order === "new" ? compare(second, first) : compare(first, second)) || compare(a.deal.name, b.deal.name);
  });
  const missing = result ? rows.filter(row => !row.info).length : 0;
  const selected = Object.values(filters).filter(Boolean).length + Number(products.length > 0) + Number(!!(from || until))
    + Number(!!reasonCluster) + Number(onlyFastTrack);
  const actionable = rows.filter(row => row.info?.actionable).length;
  const rolloutRows = rollout ? visible.flatMap(({ info }) => info?.rollout ? [info] : []) : [];
  const ages = rolloutRows.flatMap(row => row.age === null ? [] : [row.age]).sort((a, b) => a - b);
  const middle = Math.floor(ages.length / 2);
  const median = ages.length ? Math.round((ages[middle]! + ages[Math.floor((ages.length - 1) / 2)]!) / 2) : null;
  const pastDue = rolloutRows.filter(({ rollout: progress }) => expectedStartStatus(progress?.expectedStart ?? null, today) === "overdue").length;
  const unscheduled = rolloutRows.filter(({ rollout: progress }) => !progress?.expectedStart).length;

  if (closing) return <LostDialog deals={[closing]} fromWarning onClose={() => {
    changingDialog.current = false;
    setClosing(null);
  }} onDone={ids => {
    setClosed(current => [...current, ...ids]);
    setExpanded(null);
    setOnlyAction(false);
    onChanged();
  }} />;

  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent
      className="onboarding-dialog"
      onOpenAutoFocus={() => {
        if (!trigger.current && document.activeElement instanceof HTMLElement) trigger.current = document.activeElement;
      }}
      onCloseAutoFocus={event => {
        event.preventDefault();
        if (!changingDialog.current) trigger.current?.focus({ preventScroll: true });
      }}
    >
      <header className="onboarding-header">
        <DialogTitle>{payload.title}</DialogTitle>
        <DialogDescription>{payload.subtitle}</DialogDescription>
      </header>
      <div className="onboarding-scroll">
        <div className="onboarding-toolbar">
          <p role="status">{visible.length} de {rows.length} deals{!result && deals.length ? " · Consultando HubSpot…" : ""}</p>
          {actionable > 0 && <button type="button" className="onboarding-action-filter" aria-pressed={onlyAction} onClick={() => setOnlyAction(value => !value)}>
            {actionable} {actionable === 1 ? "requiere" : "requieren"} acción
          </button>}
          <label className="onboarding-sort"><span>Orden</span>
            <select value={order} onChange={event => setOrder(event.target.value as Order)}>
              {warning && <option value="priority">Prioridad</option>}
              <option value="old">Fecha · más antigua</option>
              <option value="new">Fecha · más reciente</option>
              <option value="product">Producto</option>
              <option value="ownerId">AE/KAM</option>
              <option value="pm">PM</option>
              <option value="csm">CSM</option>
            </select>
          </label>
        </div>
        {ageLimits && <div className="onboarding-age-legend" role="group" aria-label="Semáforo de días en etapa">
          <span>Días en etapa</span>
          <span data-age-status="recent">{ageLabels.recent} · 0–{ageLimits.reviewFrom - 1}</span>
          <span data-age-status="review">{ageLabels.review} · {ageLimits.reviewFrom}–{ageLimits.priorityFrom - 1}</span>
          <span data-age-status="priority">{ageLabels.priority} · {ageLimits.priorityFrom}+</span>
        </div>}
        {!rollout && (reasonClusters.length > 0 || fastTrackCount > 0 || onlyFastTrack) && (
          <div className="onboarding-clusters" role="group" aria-label="Filtros rápidos de onboarding">
            {(fastTrackCount > 0 || onlyFastTrack) && <button type="button" data-fast-track aria-pressed={onlyFastTrack}
              onClick={() => setOnlyFastTrack(value => !value)}>
              Candidatos E8 <strong>{fastTrackCount}</strong>
            </button>}
            {reasonClusters.map(([reason, total]) => <button type="button" key={reason} aria-pressed={reasonCluster === reason}
              onClick={() => setReasonCluster(current => current === reason ? null : reason)}>
              {reason} <strong>{total}</strong>
            </button>)}
          </div>
        )}
        {rolloutRows.length > 0 && <div className="rollout-summary" aria-label="Métricas de marcha blanca">
          <span>Mediana en E7 <strong>{median === 0 ? "0 días" : duration(median)}</strong></span>
          <span data-risk={pastDue > 0 || undefined}>Fechas vencidas <strong>{pastDue}</strong></span>
          <span>Sin inicio estimado <strong>{unscheduled}</strong></span>
        </div>}
        <details className="onboarding-filters">
          <summary><SlidersHorizontal size={14} aria-hidden="true" /> Filtros{selected ? ` (${selected})` : ""}</summary>
          <div className="onboarding-filter-grid">
            {filterFields.map(key => key === "product"
              ? <ProductFilter key={key} options={productOptions} selected={products} onChange={setProducts} />
              : <label key={key}>{filterNames[key]}
                <select aria-label={filterNames[key]} value={filters[key] ?? ""} onChange={event => setFilters(current => ({ ...current, [key]: event.target.value }))}>
                  <option value="">Todos</option>
                  {options[key].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>)}
            <label>Fecha para filtrar y ordenar
              <select value={dateField} onChange={event => setDateField(event.target.value as DateField)}>
                {rollout && <option value="expectedStart">Inicio estimado de servicio</option>}
                {rollout && <option value="enteredRollout">Entrada a Marcha blanca</option>}
                {warning && <option value="enteredWarning">Entrada a Warning</option>}
                <option value="enteredE6">Entrada a E6</option>
                <option value="closeDate">Cierre</option>
              </select>
            </label>
            <label>Desde <input type="date" value={from} max={until || undefined} onChange={event => setFrom(event.target.value)} /></label>
            <label>Hasta <input type="date" value={until} min={from || undefined} onChange={event => setUntil(event.target.value)} /></label>
            <button type="button" className="cell-button filter-clear" disabled={!selected && !onlyAction} onClick={() => { setFilters({}); setProducts([]); setFrom(""); setUntil(""); setOnlyAction(false); setReasonCluster(null); setOnlyFastTrack(false); }}>Limpiar filtros</button>
          </div>
        </details>
        {(missing > 0 || moved > 0) && <p className="onboarding-message" role="status">
          {missing > 0 && <>{missing} sin datos verificados. <button type="button" className="cell-button" onClick={() => setRetry(n => n + 1)}>Reintentar</button></>}
          {moved > 0 && <> {moved} ya cambiaron de etapa.</>}
        </p>}
        {visible.length ? <ul className="onboarding-list">
          {visible.map(({ deal, info, context, ownerId, owner }) => {
            const open = expanded === deal.id;
            const stage = info ? onboardingStage(info) : result ? "Sin verificar" : "Consultando…";
            const progress = info?.rollout;
            const start = expectedStartStatus(progress?.expectedStart ?? null, today);
            const health = progress?.companyHealth;
            const projectAlerts = info && (info.ssppAlert || info.financeAlerts.length);
            const alerts = warning && info ? onboardingWarningAlerts(info) : null;
            const alertLabels = alerts ? [
              ...(alerts.kickoff ? ["Kick off pendiente"] : alerts.sspp ? [`SSPP · ${alerts.sspp}`] : []),
              ...alerts.finance.map(value => `Finanzas · ${value}`),
            ] : [];
            const reasons = context?.reasons.filter(reason => !alertLabels.includes(reason)) ?? [];
            const fastTrack = info?.fastTrack;
            const role = roleOfOwner(ownerId);
            const age = info?.age ?? null;
            const ageStatus = mode === "rollout" ? null : onboardingAgeStatus(mode, age);
            const mrrStatus = billingLabel(info?.mrrBillingStatus, info);
            const setupStatus = billingLabel(info?.setupBillingStatus, info);
            return <li key={deal.id} data-action={info?.actionable || undefined}>
              <div className="onboarding-row-wrap" data-tools={warning || undefined}>
                <button type="button" className="onboarding-row" aria-expanded={open} onClick={() => setExpanded(open ? null : deal.id)}>
                  <span className="onboarding-identity">
                    <strong>{deal.name}</strong>
                    <small>{[info?.kind, ...(info?.products ?? [])].filter(Boolean).join(" · ") || "—"}</small>
                    {alertLabels.length > 0 && <span className="onboarding-row-alerts">
                      <span><TriangleAlert size={13} aria-hidden="true" /> Alertas</span>
                      {alertLabels.map(value => <small key={value} title={value}>{value}</small>)}
                    </span>}
                    {reasons.length > 0 && <small className="onboarding-reasons">Motivo · {reasons.join(" · ")}</small>}
                    {!warning && context?.sspp && <small className="onboarding-reasons onboarding-sspp-reason">Alerta SSPP · {context.sspp}</small>}
                    {context?.hasOther && !context.sspp && <small>Otro · sin detalle en SSPP</small>}
                    {warning && context?.groups.includes(missingWarningReason) && <small>{missingWarningReason}</small>}
                    {info?.kickoffDate && (alerts?.kickoff || context?.groups.includes("Kick off pendiente")) && <small>Fecha de kick off registrada · {dateLabel(info.kickoffDate)}</small>}
                  </span>
                  <span className="onboarding-progress">
                    {info?.actionable && <small className="onboarding-priority">Tomar acción</small>}
                    {rollout ? <>
                      <strong>Salud · <span data-risk={!!health && riskLabels.has(health) || undefined}>{health ?? (info?.companyChecked ? "Sin registro" : "Sin verificar")}</span></strong>
                      {!!projectAlerts && <small>Con alertas del proyecto</small>}
                    </> : <>
                      <strong>{stage}</strong>
                      <small>{info ? `Datos fiscales · ${fiscalLabels[info.fiscal]}` : "Datos fiscales · —"}</small>
                      {fastTrack && <span className="onboarding-fast-track" data-delayed={fastTrack.overOneDay || undefined}>
                        <strong>Candidato E8</strong><small>{fastTrackLabels[fastTrack.kind]}{fastTrack.overOneDay && " · más de 24 h"}</small>
                      </span>}
                    </>}
                  </span>
                  <span className="onboarding-overview">
                    <strong className="onboarding-age" data-age-status={ageStatus ?? undefined}>
                      <span>{ageStatus === "unknown" ? "Sin dato" : duration(age)} <small>{rollout ? "en E7" : warning ? "en Warning" : "en E6"}</small>
                        {ageStatus && ageStatus !== "unknown" && <span className="sr-only"> · {ageLabels[ageStatus]}</span>}
                      </span>
                    </strong>
                    <small>{owner}{role ? ` · ${role}` : ""}</small>
                    {info && <small>PM {info.pm ?? "—"} · CSM {info.csm ?? "—"}</small>}
                  </span>
                  <span className={rollout ? "onboarding-money" : "onboarding-money onboarding-billing"}>
                    {rollout ? <>
                      <small>Inicio estimado</small>
                      <strong data-risk={start === "overdue" || undefined}>{dateLabel(progress?.expectedStart ?? null)}</strong>
                      {info && start !== "scheduled" && <small data-risk={start === "overdue" || undefined}>{startLabels[start]}</small>}
                    </> : <>
                      <BillingLine label="MRR" amount={price(info?.mrr ?? null, info?.currency ?? null)} status={mrrStatus} />
                      <BillingLine label="Setup" amount={price(info?.setup ?? null, info?.currency ?? null)} status={setupStatus} />
                    </>}
                  </span>
                  <ChevronDown className="onboarding-chevron" size={16} aria-hidden="true" />
                  {warning && info?.warningContact && <WarningContactRow contact={info.warningContact} conversation={info.warningConversation} />}
                </button>
                {warning && <div className="onboarding-row-tools">
                  <DealActionMenu name={deal.name} triggerId={toolsId(deal.id)}>
                    <div className="deal-actions" role="group" aria-label={`Herramientas de ${deal.name}`}>
                      <DealActivityActions onNote={() => setActivity({ kind: "note", deal })}
                        onTask={() => setActivity({ kind: "task", deal })} />
                      <CopyTextButton compact getText={() => deal.url} title="Copiar enlace del deal">Copiar enlace</CopyTextButton>
                      <a className="deal-tool" href={deal.url} target="_blank" rel="noreferrer" title="Abrir en HubSpot" aria-label="Abrir en HubSpot">
                        <ArrowUpRight className="deal-tool-icon" aria-hidden="true" />
                      </a>
                    </div>
                  </DealActionMenu>
                </div>}
              </div>
              {open && <div className="onboarding-details">
                {rollout && <ol className="rollout-path" aria-label="Hitos hacia el inicio de servicio">
                  {progress?.milestones.map(event => <li key={event.label}><small>{event.label}</small><strong>{dateLabel(event.at)}</strong></li>)}
                  <li aria-current="step"><small>Marcha blanca · E7</small><strong>{dateLabel(progress?.enteredAt ?? null)}</strong></li>
                  <li data-planned="true"><small>Inicio estimado · E8</small><strong data-risk={start === "overdue" || undefined}>{dateLabel(progress?.expectedStart ?? null)}</strong></li>
                </ol>}
                <dl>
                  {rollout ? <div><dt>Salud de la empresa · HubSpot</dt><dd>{health ?? (info?.companyChecked ? "Sin registro" : "Sin verificar")}</dd></div> :
                    <div><dt>Entrada a E6</dt><dd>{dateLabel(info?.enteredE6 ?? null)}</dd></div>}
                  {warning && <div><dt>Entrada a Warning</dt><dd>{dateLabel(info?.enteredWarning ?? null)}</dd></div>}
                  {warning && info?.previousStage && <div><dt>Etapa anterior</dt><dd>{info.previousStage}</dd></div>}
                  {!rollout && <div><dt>Fecha de cierre</dt><dd>{dateLabel(info?.closeDate ?? null)}</dd></div>}
                  <div><dt>PM</dt><dd>{info?.pm ?? "—"}</dd></div>
                  <div><dt>CSM</dt><dd>{info?.csm ?? (info?.companyChecked ? "—" : "Sin verificar")}</dd></div>
                  {info?.kickoffDate && !rollout && <div><dt>Fecha de kick off</dt><dd>{dateLabel(info.kickoffDate)}</dd></div>}
                  {warning && !!info?.warningReasons.length && <div><dt>Motivo Warning</dt><dd>{info.warningReasons.join(" · ")}</dd></div>}
                  {!rollout && <div><dt>Credenciales</dt><dd>{signalLabel(info?.credentials ?? null, info?.credentialsFlag ? "Registradas en CRM · envío sin verificar" : info?.checkedEmails && info.checkedNotes ? "Sin envío registrado" : "Sin verificar")}</dd></div>}
                  {!rollout && <div><dt>Último recordatorio</dt><dd>{signalLabel(info?.reminder ?? null, info?.checkedNotes ? "Sin registro" : "Sin verificar")}</dd></div>}
                  {!rollout && <div><dt>Última carga de documentos</dt><dd>{signalLabel(info?.uploaded ?? null, info?.checkedNotes ? "Sin registro" : "Sin verificar")}</dd></div>}
                  <div><dt>Portal Cliente</dt><dd>{info?.portalStep ?? "—"}</dd></div>
                  {!rollout && <div><dt>Facturación MRR</dt><dd>{mrrStatus}</dd></div>}
                  {!rollout && <div><dt>Facturación Setup / OTF</dt><dd>{setupStatus}</dd></div>}
                  {!rollout && <div><dt>Control financiero</dt><dd>{info?.finance ?? "—"}</dd></div>}
                  {!warning && !!info?.financeAlerts.length && <div><dt>Alertas de Finanzas</dt><dd>{info.financeAlerts.join(" · ")}</dd></div>}
                  {!warning && info?.ssppAlert && <div><dt>Alerta SSPP</dt><dd>{info.ssppAlert}</dd></div>}
                  {rollout && info?.warningDelay && <div><dt>Motivo de retraso</dt><dd>{info.warningDelay}</dd></div>}
                </dl>
                {rollout && <p className="rollout-process">
                  El PM lidera la validación de la entrega. CS acompaña y recibe el traspaso al inicio de servicio validado.
                  {" "}<a href={OPERATIVA} target="_blank" rel="noreferrer">Ver Operativa comercial <ArrowUpRight size={13} aria-hidden="true" /></a>
                </p>}
                {alerts && (alerts.kickoff || alerts.sspp || alerts.finance.length > 0 || info?.warningDelay) &&
                  <section className="onboarding-alert-detail" aria-label="Alertas del deal">
                    <strong>Alertas del deal</strong>
                    <dl>
                      {alerts.kickoff && <div><dt>Kick off pendiente</dt><dd>{info?.kickoffDate ? dateLabel(info.kickoffDate) : "Sin fecha registrada"}</dd></div>}
                      {alerts.sspp && <div><dt>Alerta SSPP</dt><dd>{alerts.sspp}</dd></div>}
                      {!!alerts.finance.length && <div><dt>Alertas de Finanzas</dt><dd>{alerts.finance.join(" · ")}</dd></div>}
                      {info?.warningDelay && <div><dt>Motivo de retraso</dt><dd>{info.warningDelay}</dd></div>}
                    </dl>
                  </section>}
                {warning && info?.warningConversation && <section className="onboarding-conversation-detail" aria-label="Última conversación en Warning">
                  <strong>Última conversación en Warning · {dateLabel(info.warningConversation.date)}</strong>
                  <p>{info.warningConversation.text}</p>
                </section>}
                {warning && info?.warningContact && <p className="onboarding-contact-context">
                  La frecuencia considera los días con intercambio registrado en los últimos 14 días de esta estadía en Warning.
                </p>}
                <div className="onboarding-actions">
                  <a href={deal.url} target="_blank" rel="noreferrer">Abrir en HubSpot <ArrowUpRight size={14} aria-hidden="true" /></a>
                  {warning && info && <button type="button" className="onboarding-close-lost" onClick={() => { changingDialog.current = true; setClosing(deal); }}>Mover a Deal perdido…</button>}
                </div>
              </div>}
            </li>;
          })}
        </ul> : <p className="onboarding-message">{rows.length ? "No hay deals que coincidan con los filtros." : "No hay deals en esta vista."}</p>}
      </div>
      {activity?.kind === "note" && <NoteDialog deals={[activity.deal]} onClose={() => setActivity(null)} returnFocus={returnToTools} />}
      {activity?.kind === "task" && <TaskDialog deal={activity.deal} onClose={() => setActivity(null)} returnFocus={returnToTools} />}
    </DialogContent>
  </Dialog>;
}
