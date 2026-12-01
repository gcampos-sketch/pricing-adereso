import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, SlidersHorizontal } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getOnboardingDeals } from "@/lib/onboarding-deals.functions";
import { fiscalLabels, onboardingStage, type OnboardingDeal, type OnboardingMode, type OnboardingSignal } from "@/lib/onboarding-deals";
import { roleOfOwner } from "@/lib/owner-roles";
import type { DealDTO, Drilldown } from "@/lib/pulse-types";
import { LostDialog } from "./DealModal";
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
type DateField = "enteredE6" | "enteredWarning" | "closeDate";
type TextField = "ownerId" | "pm" | "csm" | "product" | "reason";
type Order = "priority" | "old" | "new" | TextField;
const blank = "sin-asignar";
const filterNames: Record<TextField, string> = { ownerId: "AE/KAM", pm: "PM", csm: "CSM", product: "Producto", reason: "Motivo Warning" };

export function OnboardingDealsDialog({ payload, mode, readAt, ownerLabels, onClose, onChanged }: {
  payload: Drilldown; mode: OnboardingMode; readAt: string; ownerLabels: Record<string, string>; onClose: () => void; onChanged: () => void;
}) {
  const warning = mode === "warning";
  const deals = [...new Map(payload.deals.map(deal => [deal.id, deal])).values()];
  const idsKey = JSON.stringify(deals.map(deal => deal.id).sort());
  const [retry, setRetry] = useState(0);
  const [filters, setFilters] = useState<Partial<Record<TextField, string>>>({});
  const [order, setOrder] = useState<Order>(warning ? "priority" : "old");
  const [dateField, setDateField] = useState<DateField>(warning ? "enteredWarning" : "enteredE6");
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");
  const [onlyAction, setOnlyAction] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [closing, setClosing] = useState<DealDTO | null>(null);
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
    return [{ deal, info, ownerId: ownerId || blank, owner }];
  });
  const options: Record<TextField, ReadonlyArray<readonly [string, string]>> = {
    ownerId: [...new Map(rows.map(row => [row.ownerId, row.owner])).entries()].sort((a, b) => compare(a[1], b[1])),
    pm: choices(rows.flatMap(row => row.info?.pm ? [row.info.pm] : [])),
    csm: choices(rows.flatMap(row => row.info?.csm ? [row.info.csm] : [])),
    product: choices(rows.flatMap(row => row.info?.products ?? [])),
    reason: choices(rows.flatMap(row => row.info?.warningReasons ?? [])),
  };
  function values(row: typeof rows[number], key: TextField): string[] {
    if (key === "ownerId") return [row.ownerId];
    if (key === "product") return row.info?.products ?? [];
    if (key === "reason") return row.info?.warningReasons ?? [];
    return row.info?.[key] ? [row.info[key]] : [];
  }
  function sortValue(row: typeof rows[number]) {
    if (order === "priority") return row.info?.enteredWarning ?? "";
    if (order === "old" || order === "new") return row.info?.[dateField] ?? "";
    if (order === "ownerId") return row.ownerId === blank ? "" : row.owner;
    return [...values(row, order)].sort(compare)[0] ?? "";
  }
  const visible = rows.filter(row => {
    if (onlyAction && !row.info?.actionable) return false;
    const day = row.info?.[dateField];
    if ((from || until) && (!day || (from && dateKey(day) < from) || (until && dateKey(day) > until))) return false;
    return Object.entries(filters).every(([key, value]) => !value || values(row, key as TextField).includes(value));
  }).sort((a, b) => {
    if (a.info?.actionable !== b.info?.actionable && order === "priority") {
      return Number(!!b.info?.actionable) - Number(!!a.info?.actionable);
    }
    const first = sortValue(a), second = sortValue(b);
    if (!first || !second) return Number(!first) - Number(!second) || compare(a.deal.name, b.deal.name);
    return (order === "new" ? compare(second, first) : compare(first, second)) || compare(a.deal.name, b.deal.name);
  });
  const missing = result ? rows.filter(row => !row.info).length : 0;
  const selected = Object.values(filters).filter(Boolean).length + Number(!!(from || until));
  const actionable = rows.filter(row => row.info?.actionable).length;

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
        <details className="onboarding-filters">
          <summary><SlidersHorizontal size={14} aria-hidden="true" /> Filtros{selected ? ` (${selected})` : ""}</summary>
          <div className="onboarding-filter-grid">
            {(Object.keys(filterNames) as TextField[]).filter(key => key !== "reason" || warning).map(key => <label key={key}>{filterNames[key]}
              <select aria-label={filterNames[key]} value={filters[key] ?? ""} onChange={event => setFilters(current => ({ ...current, [key]: event.target.value }))}>
                <option value="">Todos</option>
                {options[key].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>)}
            <label>Fecha para filtrar y ordenar
              <select value={dateField} onChange={event => setDateField(event.target.value as DateField)}>
                {warning && <option value="enteredWarning">Entrada a Warning</option>}
                <option value="enteredE6">Entrada a E6</option>
                <option value="closeDate">Cierre</option>
              </select>
            </label>
            <label>Desde <input type="date" value={from} max={until || undefined} onChange={event => setFrom(event.target.value)} /></label>
            <label>Hasta <input type="date" value={until} min={from || undefined} onChange={event => setUntil(event.target.value)} /></label>
            <button type="button" className="cell-button" disabled={!selected && !onlyAction} onClick={() => { setFilters({}); setFrom(""); setUntil(""); setOnlyAction(false); }}>Limpiar filtros</button>
          </div>
        </details>
        {(missing > 0 || moved > 0) && <p className="onboarding-message" role="status">
          {missing > 0 && <>{missing} sin datos verificados. <button type="button" className="cell-button" onClick={() => setRetry(n => n + 1)}>Reintentar</button></>}
          {moved > 0 && <> {moved} ya cambiaron de etapa.</>}
        </p>}
        {visible.length ? <ul className="onboarding-list">
          {visible.map(({ deal, info, ownerId, owner }) => {
            const open = expanded === deal.id;
            const stage = info ? onboardingStage(info) : result ? "Sin verificar" : "Consultando…";
            const reasons = info?.warningReasons ?? [];
            const role = roleOfOwner(ownerId);
            return <li key={deal.id} data-action={info?.actionable || undefined}>
              <button type="button" className="onboarding-row" aria-expanded={open} onClick={() => setExpanded(open ? null : deal.id)}>
                <span className="onboarding-identity">
                  <strong>{deal.name}</strong>
                  <small>{[info?.kind, ...(info?.products ?? [])].filter(Boolean).join(" · ") || "—"}</small>
                  {warning && reasons.length > 0 && <small className="onboarding-reasons">{reasons.join(" · ")}</small>}
                </span>
                <span className="onboarding-progress">
                  {info?.actionable && <small className="onboarding-priority">Tomar acción</small>}
                  <strong>{stage}</strong>
                  <small>{info ? `Datos fiscales · ${fiscalLabels[info.fiscal]}` : "Datos fiscales · —"}</small>
                </span>
                <span className="onboarding-overview">
                  <strong>{duration(info?.age ?? null)} <small>{warning ? "en Warning" : "en E6"}</small></strong>
                  <small>{owner}{role ? ` · ${role}` : ""}</small>
                  {info && <small>PM {info.pm ?? "—"} · CSM {info.csm ?? "—"}</small>}
                </span>
                <span className="onboarding-money">
                  <strong>{price(info?.mrr ?? null, info?.currency ?? null)} <small>MRR</small></strong>
                  <small>{price(info?.setup ?? null, info?.currency ?? null)} setup</small>
                </span>
                <ChevronDown className="onboarding-chevron" size={16} aria-hidden="true" />
              </button>
              {open && <div className="onboarding-details">
                <dl>
                  <div><dt>Entrada a E6</dt><dd>{dateLabel(info?.enteredE6 ?? null)}</dd></div>
                  {warning && <div><dt>Entrada a Warning</dt><dd>{dateLabel(info?.enteredWarning ?? null)}</dd></div>}
                  {warning && info?.previousStage && <div><dt>Etapa anterior</dt><dd>{info.previousStage}</dd></div>}
                  <div><dt>Fecha de cierre</dt><dd>{dateLabel(info?.closeDate ?? null)}</dd></div>
                  <div><dt>PM</dt><dd>{info?.pm ?? "—"}</dd></div>
                  <div><dt>CSM</dt><dd>{info?.companyChecked ? info.csm ?? "—" : "Sin verificar"}</dd></div>
                  <div><dt>Credenciales</dt><dd>{signalLabel(info?.credentials ?? null, info?.credentialsFlag ? "Registradas en CRM · envío sin verificar" : info?.checkedEmails && info.checkedNotes ? "Sin envío registrado" : "Sin verificar")}</dd></div>
                  <div><dt>Último recordatorio</dt><dd>{signalLabel(info?.reminder ?? null, info?.checkedNotes ? "Sin registro" : "Sin verificar")}</dd></div>
                  <div><dt>Última carga de documentos</dt><dd>{signalLabel(info?.uploaded ?? null, info?.checkedNotes ? "Sin registro" : "Sin verificar")}</dd></div>
                  <div><dt>Portal Cliente</dt><dd>{info?.portalStep ?? "—"}</dd></div>
                  <div><dt>Factura setup</dt><dd>{info?.invoice ?? "—"}</dd></div>
                  <div><dt>Control financiero</dt><dd>{info?.finance ?? "—"}</dd></div>
                  {!!info?.financeAlerts.length && <div><dt>Alertas de Finanzas</dt><dd>{info.financeAlerts.join(" · ")}</dd></div>}
                  {info?.ssppAlert && <div><dt>Alerta SSPP</dt><dd>{info.ssppAlert}</dd></div>}
                  {warning && info?.warningDelay && <div><dt>Motivo de retraso</dt><dd>{info.warningDelay}</dd></div>}
                </dl>
                <div className="onboarding-actions">
                  <a href={deal.url} target="_blank" rel="noreferrer">Abrir en HubSpot <ArrowUpRight size={14} aria-hidden="true" /></a>
                  {warning && info && <button type="button" className="onboarding-close-lost" onClick={() => { changingDialog.current = true; setClosing(deal); }}>Mover a Deal perdido…</button>}
                </div>
              </div>}
            </li>;
          })}
        </ul> : <p className="onboarding-message">{rows.length ? "No hay deals que coincidan con los filtros." : "No hay deals en esta vista."}</p>}
      </div>
    </DialogContent>
  </Dialog>;
}
