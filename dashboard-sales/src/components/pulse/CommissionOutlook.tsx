import { useState, type FormEvent } from "react";
import { CommissionRate } from "./CommissionRate";
import { useCommissionTarget } from "@/hooks/use-commission-preference";
import type { DealDTO } from "@/lib/pulse-types";
import { classifyQuotaDeal, periodOfDate } from "@/lib/quota-eligibility";
import { commissionForecast, commissionNumber, evaluateCommission, estimatedCommissionArr, commissionSummary, type CommissionBases } from "@/lib/won-commission";

export type CommissionRow = { deal: DealDTO } & ReturnType<typeof evaluateCommission>;

const currencyAmount = (value: number, currency = "USD") => new Intl.NumberFormat("es-CL", {
  style: "currency", currency, currencyDisplay: "code", maximumFractionDigits: currency === "CLP" ? 0 : 2,
}).format(value);
const percent = (value: number) => `${value.toLocaleString("es-CL", { maximumFractionDigits: 2 })}%`;
const factor = (value: number) => `×${value.toLocaleString("es-CL", { maximumFractionDigits: 5 })}`;

export function ContractTotals({ rows }: { rows: CommissionRow[] }) {
  const totals = new Map<string, number>();
  let missing = 0;
  for (const { deal } of rows) {
    const data = deal.commissionFinancials;
    if (!data?.currency || data.contractValue === null) {
      missing++;
      continue;
    }
    totals.set(data.currency, (totals.get(data.currency) ?? 0) + data.contractValue);
  }
  return <>
    <div className="commission-contract-total">
      {totals.size ? [...totals].sort().map(([currency, amount]) => (
        <strong key={currency}>{currencyAmount(amount, currency)}</strong>
      )) : <strong>—</strong>}
    </div>
    <small>{rows.length} {rows.length === 1 ? "negocio" : "negocios"}{missing > 0 && ` · ${missing} sin valor de contrato`}</small>
  </>;
}

export function CommissionDealAmount({ deal, arr, save }: {
  deal: DealDTO;
  arr: number | null;
  save: (value: number | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const data = deal.commissionFinancials;
  const value = data?.currency && data.contractValue !== null ? currencyAmount(data.contractValue, data.currency) : "Sin dato";
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = String(new FormData(event.currentTarget).get("arr") ?? "");
    const amount = commissionNumber(raw);
    if (raw && amount === null) return;
    try {
      save(amount);
      setEditing(false);
    } catch {
      setError("No se pudo guardar en este navegador.");
    }
  }

  return <>
    <strong>{value}</strong>
    {editing ? <form className="commission-arr" onSubmit={submit}>
        <label>ARR comisionable verificado (USD)
          <input autoFocus type="number" name="arr" min="0" step=".01" defaultValue={arr ?? ""} />
        </label>
        <div>
          <button className="cell-button" type="submit">Guardar base</button>
          <button className="cell-button" type="button" onClick={() => setEditing(false)}>Cancelar</button>
        </div>
        {error && <small role="alert">{error}</small>}
      </form> : <small>
        {arr !== null && <>{currencyAmount(arr)} de ARR · </>}
        <button type="button" className="cell-button" aria-label={`${arr === null ? "Ingresar" : "Editar"} ARR de ${deal.name}`} onClick={() => {
          setError("");
          setEditing(true);
        }}>{arr === null ? "Ingresar ARR verificado" : "Editar base"}</button>
      </small>}
  </>;
}

type QuarterRows = Map<string, CommissionRow[]>;
type OutlookOwner = { name: string; quarters: QuarterRows };

function OwnerCommission({ id, name, quarters, attainmentByQuarter, amounts, onShowDeals }: OutlookOwner & {
  id: string;
  attainmentByQuarter: Record<string, Record<string, number | null>>;
  amounts: Map<string, number | null>;
  onShowDeals: (ownerId: string, quarter: string) => void;
}) {
  const [target, saveTarget] = useCommissionTarget(id);
  const [error, setError] = useState("");
  return <article className="commission-owner-card">
    <header>
      <h4>{name}</h4>
      {id && <label>Comisión base
        <span>
          <input type="number" min="0" max="100" step=".01" aria-label={`Comisión base de ${name}`}
            placeholder="—" value={target} onChange={event => {
              const next = event.target.value;
              if (event.target.validity.rangeOverflow || event.target.validity.rangeUnderflow) return;
              try { saveTarget(next); setError(""); }
              catch { setError("No se pudo guardar el porcentaje."); }
            }} /> %
        </span>
      </label>}
    </header>
    {error && <p className="pulse-section-context" role="alert">{error}</p>}
    {[...quarters].sort(([a], [b]) => b.localeCompare(a)).map(([period, rows]) => {
      const attainment = attainmentByQuarter[period]?.[id] ?? null;
      const result = commissionForecast(rows.map(row => ({ ready: row.group === "ready", arr: amounts.get(row.deal.id) ?? null })), attainment, commissionNumber(target));
      const total = result.estimate && (result.estimate.ready ?? 0) + (result.estimate.pending ?? 0);
      return <div className="commission-owner-quarter" key={period}>
        <div className="commission-owner-period">
          <button className="cell-button" type="button" onClick={() => onShowDeals(id, period)}
            aria-label={`Ver negocios de ${name} · ${period || "sin trimestre"}`}>
            {period || "Sin trimestre"} <span>· {rows.length} {rows.length === 1 ? "negocio" : "negocios"}</span>
          </button>
          {total !== null && <strong title={result.known < rows.length ? "Estimación parcial" : "Estimación total"}>{currencyAmount(total)}{result.known < rows.length && <span> parcial</span>}</strong>}
        </div>
        <p className="commission-owner-rate">
          {attainment === null ? "Sin cuota trimestral" : `${percent(attainment)} de cuota`}
          {result.band && <> · {factor(result.band.factor)}{result.band.asterisk && "*"}</>}
          {result.appliedRate !== null && <> · {percent(result.appliedRate)} aplicado</>}
        </p>
        {result.estimate ? <dl className="commission-owner-breakdown">
          <div><dt>Lista</dt><dd>{result.estimate.ready === null ? "—" : currencyAmount(result.estimate.ready)}</dd></div>
          <div><dt>Pendiente</dt><dd>{result.estimate.pending === null ? "—" : currencyAmount(result.estimate.pending)}</dd></div>
          </dl> : <p className="commission-owner-rate">{result.band && result.appliedRate === null
            ? "Define la comisión base"
            : !result.known ? "Falta ARR comisionable" : "Estimación sin cuota disponible"}</p>}
        {result.known < rows.length && <small>{result.known} de {rows.length} con ARR verificado</small>}
      </div>;
    })}
  </article>;
}

export function CommissionOutlook({ rows, attainmentByQuarter, amounts, onShowDeals }: {
  rows: CommissionRow[];
  attainmentByQuarter: Record<string, Record<string, number | null>>;
  amounts: Map<string, number | null>;
  onShowDeals: (ownerId: string, quarter: string) => void;
}) {
  const owners = new Map<string, OutlookOwner>();
  for (const row of rows) {
    const { deal } = row;
    const owner = owners.get(deal.ownerId) ?? { name: deal.owner, quarters: new Map() };
    const period = commissionQuarter(deal);
    const group = owner.quarters.get(period) ?? [];
    group.push(row);
    owner.quarters.set(period, group);
    owners.set(deal.ownerId, owner);
  }
  return <section className="commission-outlook" aria-labelledby="commission-outlook-title">
    <h3 className="pulse-h3" id="commission-outlook-title">Comisión estimada con ARR validado</h3>
    <p className="pulse-section-context">Cálculo alternativo sólo con bases ARR ingresadas y validadas por Finanzas. Las bases se guardan en este navegador.</p>
    <div className="commission-owner-grid">
      {[...owners].sort(([, a], [, b]) => a.name.localeCompare(b.name, "es")).map(([id, owner]) =>
        <OwnerCommission key={id} id={id} {...owner} amounts={amounts} attainmentByQuarter={attainmentByQuarter} onShowDeals={onShowDeals} />)}
    </div>
    {Object.values(attainmentByQuarter).some(byOwner => [...owners.keys()].some(id => (byOwner[id] ?? 0) >= 120)) &&
      <p className="pulse-section-context">* Desde 120% se muestra la tasa base por negocio. Finanzas liquida los aceleradores sobre el excedente y los bonos por separado.</p>}
  </section>;
}

export const commissionQuarter = (deal: DealDTO) => Number.isFinite(Date.parse(deal.closeDateValue)) ? periodOfDate(deal.closeDateValue) : "";


/** One compact quarter/owner summary, even when the master view contains the entire team or year. */
export function CommissionHeadline({ rows, amounts, bases }: { rows: CommissionRow[]; amounts: Map<string, number | null>; bases: CommissionBases }) {
  const [choice, setChoice] = useState("");
  const groups = new Map<string, { id: string; name: string; period: string; rows: CommissionRow[] }>();
  for (const row of rows) {
    const { deal } = row;
    const period = commissionQuarter(deal);
    if (!period || !deal.ownerId) continue;
    const key = JSON.stringify([deal.ownerId, period]);
    const group = groups.get(key) ?? { id: deal.ownerId, name: deal.owner, period, rows: [] };
    group.rows.push(row);
    groups.set(key, group);
  }
  const entries = [...groups].sort(([, a], [, b]) => b.period.localeCompare(a.period) || a.name.localeCompare(b.name, "es"));
  const picked = groups.has(choice) ? choice : entries[0]?.[0] ?? "";
  const group = groups.get(picked);
  const [target, saveTarget] = useCommissionTarget(group?.id ?? "");
  const [error, setError] = useState("");
  if (!group) return null;
  const basis = bases[group.period]?.[group.id];
  const result = commissionSummary(group.rows.map(row => {
    const deal = row.deal;
    const classification = classifyQuotaDeal(deal);
    return {
      ...estimatedCommissionArr(deal.commissionFinancials, amounts.get(deal.id)),
      ready: row.group === "ready",
      eligibilityConfirmed: classification.counts && !classification.review && Boolean(deal.dealType?.trim()) && Boolean(deal.productToHire?.trim()),
    };
  }), basis?.attainment ?? null, commissionNumber(target));
  const partial = result.known < group.rows.length;
  const money = (value: number | null) => value === null ? "—" : currencyAmount(value);
  const rate = result.appliedRate;
  const baseRate = commissionNumber(target);
  const bandText = result.band ? result.band.asterisk ? "Tasa base; aceleradores aparte" :
    `Desde ${result.band.from}% hasta < ${result.band.to}% de cumplimiento` : "Sin cuota trimestral";
  return <section className="commission-headline" aria-labelledby="commission-headline-title">
    <header className="commission-headline-header">
      <div>
        <h3 className="pulse-h3" id="commission-headline-title">Comisión posible del trimestre</h3>
        <p className="pulse-section-context">{group.name} · {group.period} · {group.rows.length} negocios ganados · USD</p>
      </div>
      <div className="commission-headline-controls">
        {entries.length > 1 && <label>Comercial y trimestre
          <select value={picked} onChange={event => { setChoice(event.target.value); setError(""); }}>
            {entries.map(([key, item]) => <option key={key} value={key}>{item.name} · {item.period}</option>)}
          </select>
        </label>}
        <label>Comisión base
          <span><input type="number" min="0" max="100" step=".01" placeholder="—" value={target}
            aria-label={`Comisión base de ${group.name}`} onChange={event => {
              if (event.target.validity.rangeOverflow || event.target.validity.rangeUnderflow) return;
              try { saveTarget(event.target.value); setError(""); } catch { setError("No se pudo guardar la tasa."); }
            }} /> %</span>
        </label>
      </div>
    </header>
    {error && <p role="alert" className="pulse-section-context">{error}</p>}
    <div className="commission-headline-grid">
      <article>
        <h4>Cumplimiento de meta</h4>
        <strong>{basis?.attainment == null ? "—" : percent(basis.attainment)}</strong>
        <small>{basis ? `${money(basis.mrr + basis.otf / 12)} de ${money(basis.quota)} computable` : "Cuota trimestral sin dato"}</small>
        {basis && <dl><div><dt>MRR recurrente ganado</dt><dd>{money(basis.mrr)}</dd></div><div><dt>Setup ÷ 12</dt><dd>{money(basis.otf / 12)}</dd></div></dl>}
      </article>
      <article>
        <h4>Tasa sobre ARR</h4>
        <strong>{rate === null ? "—" : percent(rate)}</strong>
        <CommissionRate attainment={basis?.attainment ?? null} scope={group.id} chipLabel="F. Com." />
        {rate !== null && baseRate !== null && result.band && <small className="commission-headline-formula">
          {percent(baseRate)} {factor(result.band.asterisk ? 1 : result.band.factor)} = {percent(rate)}
        </small>}
        <small>{rate === null && result.band ? "Ingresa la comisión base" : bandText}</small>
      </article>
      <article>
        <h4>Base ARR estimada</h4>
        <strong>{money(result.base)}</strong>
        <small>MRR recurrente × 12; ARR validado reemplaza estimación cuando existe</small>
        {partial && <small>{result.known} de {group.rows.length} con base disponible</small>}
      </article>
      <article data-highlight="potential">
        <h4>Potencial{partial ? " parcial" : ""}</h4>
        <strong>{money(result.potential)}</strong>
        <small>Base ARR × tasa aplicada · todos los hitos cumplidos</small>
      </article>
      <article data-highlight="unlocked">
        <h4>Desbloqueada estimada</h4>
        <strong>{money(result.unlocked)}</strong>
        <small>Tres hitos cumplidos y elegibilidad sin observaciones</small>
      </article>
      <article>
        <h4>Por desbloquear o validar</h4>
        <strong>{money(result.pending)}</strong>
        <small>Potencial menos desbloqueada</small>
      </article>
    </div>
    <p className="pulse-section-context">Cumplimiento del trimestre completo; ARR del corte visible. {result.verified} de {group.rows.length} bases validadas manualmente. {partial ? "Estimación parcial; faltan bases USD. " : ""}Estimación comercial, no liquidación de Finanzas.</p>
  </section>;
}
