import { useState, type FormEvent } from "react";
import { Check, Save } from "lucide-react";
import { useCommissionTarget, useCommissionTargets } from "@/hooks/use-commission-preference";
import type { DealDTO } from "@/lib/pulse-types";
import { classifyQuotaDeal, periodOfDate } from "@/lib/quota-eligibility";
import { aggregateCommissionSummaries, commissionNumber, evaluateCommission, estimatedCommissionArr, commissionSummary, validCommissionTarget, type CommissionBases } from "@/lib/won-commission";
import { commissionRate } from "@/lib/quarter-performance";
import { roleOfOwner, type RoleFilter } from "@/lib/owner-roles";

export type CommissionRow = { deal: DealDTO } & ReturnType<typeof evaluateCommission>;
type QuarterCommissionRow = CommissionRow & { period: string };

export const currencyAmount = (value: number, currency = "USD") => new Intl.NumberFormat("es-CL", {
  style: "currency", currency, currencyDisplay: "code", maximumFractionDigits: currency === "CLP" ? 0 : 2,
}).format(value);
const percent = (value: number) => `${value.toLocaleString("es-CL", { maximumFractionDigits: 2 })}%`;
export const formatCommissionFactor = (value: number) => `×${value.toLocaleString("es-CL", { maximumFractionDigits: 5 })}`;

export function eligibilityConfirmed(deal: DealDTO) {
  const classification = classifyQuotaDeal(deal);
  return classification.counts && !classification.review && Boolean(deal.dealType?.trim()) && Boolean(deal.productToHire?.trim());
}

function summaryRows(rows: CommissionRow[], amounts: Map<string, number | null>, verifiedOnly = false) {
  return rows.map(row => ({
    ...(verifiedOnly ? { arr: amounts.get(row.deal.id) ?? null, verified: amounts.get(row.deal.id) != null } : estimatedCommissionArr(row.deal.commissionFinancials, amounts.get(row.deal.id))),
    unlockedWeight: row.unlockedWeight,
    eligibilityConfirmed: eligibilityConfirmed(row.deal),
  }));
}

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
  const estimated = estimatedCommissionArr(deal.commissionFinancials, arr);
  const value = estimated.arr === null ? "—" : currencyAmount(estimated.arr);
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
        {estimated.verified ? "Validado · " : estimated.arr !== null ? "Estimado · " : ""}
        <button type="button" className="cell-button" aria-label={`${arr === null ? "Ingresar" : "Editar"} ARR de ${deal.name}`} onClick={() => {
          setError("");
          setEditing(true);
        }}>{arr === null ? "Validar ARR" : "Editar"}</button>
      </small>}
  </>;
}

type QuarterRows = Map<string, QuarterCommissionRow[]>;
type OutlookOwner = { name: string; quarters: QuarterRows };

function OwnerCommission({ id, name, quarters, attainmentByQuarter, amounts }: OutlookOwner & {
  id: string;
  attainmentByQuarter: Record<string, Record<string, number | null>>;
  amounts: Map<string, number | null>;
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
      const result = commissionSummary(summaryRows(rows, amounts, true), attainment, commissionNumber(target));
      const total = result.potential;
      return <div className="commission-owner-quarter" key={period}>
        <div className="commission-owner-period">
          <span>{period || "Sin entrada a 6.2"} · {rows.length} {rows.length === 1 ? "negocio" : "negocios"}</span>
          {total !== null && <strong title={result.known < rows.length ? "Estimación parcial" : "Estimación total"}>{currencyAmount(total)}{result.known < rows.length && <span> parcial</span>}</strong>}
        </div>
        <p className="commission-owner-rate">
          {attainment === null ? "Sin cuota trimestral" : `${percent(attainment)} de cuota`}
          {result.band && <> · {formatCommissionFactor(result.band.factor)}{result.band.asterisk && "*"}</>}
          {result.appliedRate !== null && <> · {percent(result.appliedRate)} aplicado</>}
        </p>
        {result.potential !== null ? <dl className="commission-owner-breakdown">
          <div><dt>Desbloqueada</dt><dd>{result.unlocked === null ? "—" : currencyAmount(result.unlocked)}</dd></div>
          <div><dt>Pendiente</dt><dd>{result.pending === null ? "—" : currencyAmount(result.pending)}</dd></div>
          </dl> : <p className="commission-owner-rate">{result.band && result.appliedRate === null
            ? "Define la comisión base"
            : !result.known ? "Falta ARR comisionable" : "Estimación sin cuota disponible"}</p>}
        {result.known < rows.length && <small>{result.known} de {rows.length} con ARR verificado</small>}
      </div>;
    })}
  </article>;
}

export function CommissionOutlook({ rows, attainmentByQuarter, amounts }: {
  rows: QuarterCommissionRow[];
  attainmentByQuarter: Record<string, Record<string, number | null>>;
  amounts: Map<string, number | null>;
}) {
  const owners = new Map<string, OutlookOwner>();
  for (const row of rows) {
    const { deal, period } = row;
    const owner = owners.get(deal.ownerId) ?? { name: deal.owner, quarters: new Map() };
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
        <OwnerCommission key={id} id={id} {...owner} amounts={amounts} attainmentByQuarter={attainmentByQuarter} />)}
    </div>
    {Object.values(attainmentByQuarter).some(byOwner => [...owners.keys()].some(id => (byOwner[id] ?? 0) >= 120)) &&
      <p className="pulse-section-context">* Desde 120% se muestra la tasa base por negocio. Finanzas liquida los aceleradores sobre el excedente y los bonos por separado.</p>}
  </section>;
}

export const commissionQuarter = (stageEntry?: string) => stageEntry && Number.isFinite(Date.parse(stageEntry)) ? periodOfDate(stageEntry) : "";


/** Summary follows the shared dashboard scope; each seller/quarter is priced independently. */
export function CommissionHeadline({ rows, amounts, bases, ownerId, owner, periods, quarter, scopePeriod, role, draft, setDraft, paidTotals, onPaidClick }: { rows: QuarterCommissionRow[]; amounts: Map<string, number | null>; bases: CommissionBases; ownerId: string; owner: string | undefined; periods: string[]; quarter: string | null; scopePeriod: string; role: RoleFilter; draft: string | null; setDraft: (value: string | null) => void; paidTotals: { count: number; amount: number | null; missing: number }; onPaidClick: () => void }) {
  const groups = new Map<string, { id: string; name: string; period: string; rows: QuarterCommissionRow[] }>();
  for (const row of rows) {
    const { deal, period } = row;
    const key = JSON.stringify([deal.ownerId, period]);
    const group = groups.get(key) ?? { id: deal.ownerId, name: deal.owner, period, rows: [] };
    group.rows.push(row);
    groups.set(key, group);
  }
  const entries = [...groups.values()];
  const team = ownerId === "team";
  const [savedTarget, saveTarget] = useCommissionTarget(ownerId);
  const target = draft ?? savedTarget;
  const validTarget = validCommissionTarget(target);
  const parsedTarget = validTarget ? commissionNumber(target) : null;
  const dirty = target !== savedTarget;
  const targets = useCommissionTargets([...new Set(entries.map(group => group.id).filter(Boolean))]);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  function commitTarget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validTarget && target.trim()) return;
    try {
      saveTarget(target);
      setDraft(null);
      setError("");
      setConfirmation(target.trim() ? "Comisión base guardada" : "Comisión base eliminada");
    } catch { setError("No se pudo guardar la tasa. Intenta nuevamente."); setConfirmation(""); }
  }
  const quotaParts = periods.flatMap(period => Object.entries(bases[period] ?? {}).filter(([id]) => (team ? id !== "team" && (role === "all" || roleOfOwner(id) === role) : id === ownerId)).map(([, basis]) => basis)).filter(item => item.attainment !== null && item.quota > 0);
  const basis = quotaParts.length ? quotaParts.reduce((sum, item) => ({quota:sum.quota + item.quota, mrr:sum.mrr + item.mrr, otf:sum.otf + item.otf}), {quota:0,mrr:0,otf:0}) : null;
  const attainment = basis && basis.quota > 0 ? (basis.mrr + basis.otf / 12) / basis.quota * 100 : null;
  const summaries = entries.map(group => commissionSummary(summaryRows(group.rows, amounts), bases[group.period]?.[group.id]?.attainment ?? null, group.id ? !team && group.id === ownerId ? parsedTarget : targets[group.id] ?? null : null));
  const combined = aggregateCommissionSummaries(summaries);
  const result = combined;
  const partial = result.known < rows.length || combined.missingGroups > 0;
  const money = (value: number | null) => value === null ? "—" : currencyAmount(value);
  const rate = combined.effectiveRate;
  const scopeName = team ? role === "all" ? "Equipo" : `Equipo ${role}` : owner ?? "Comercial";
  const selectedBand = !team && quarter ? commissionRate(bases[quarter]?.[ownerId]?.attainment ?? null, 0) : null;
  return <section className="commission-headline" aria-labelledby="commission-headline-title">
    <header className="commission-headline-header">
      <div>
        <h3 className="pulse-h3" id="commission-headline-title">Comisiones pendientes</h3>
        <p className="pulse-section-context">{scopeName} · {scopePeriod} · {rows.length} negocios por cobrar · USD</p>
      </div>
    </header>
    {!team && <form className="commission-base-form" onSubmit={commitTarget}>
      <label className="commission-base-label">Comisión base
        <span className="commission-base-input"><input type="number" min="0" max="100" step=".01" placeholder="—" value={target}
          aria-label={`Comisión base de ${scopeName}`} onChange={event => {
            setDraft(event.target.value); setConfirmation(""); setError("");
          }} /><span>%</span></span>
      </label>
      <button type="submit" className="commission-base-save" disabled={!dirty || (!!target.trim() && !validTarget)}>
        {!dirty && !!savedTarget ? <><Check size={14} aria-hidden="true" /> Guardada</> : <><Save size={14} aria-hidden="true" /> Guardar</>}
      </button>
      <small className="commission-base-status" role={error ? "alert" : "status"}>{error || confirmation || (dirty ? "Vista previa · guarda para futuras visitas" : "Se recuerda en este navegador para tu cuenta")}</small>
    </form>}
    <div className="commission-headline-grid">
      <article>
        <h4>{quarter ? `Cumplimiento ${quarter}` : quarter === null && scopePeriod !== "Todos los Q" ? `Cumplimiento ${scopePeriod.toLowerCase()}` : "Cumplimiento histórico con cuota"}</h4>
        <strong>{attainment == null ? "—" : percent(attainment)}</strong>
        <small>{basis ? `${money(basis.mrr + basis.otf / 12)} de ${money(basis.quota)} computable` : quarter === "" ? "Sin trimestre asignado" : "Cuota trimestral sin dato"}</small>
        {selectedBand && <small>Factor del Q <strong className="text-sm">{formatCommissionFactor(selectedBand.factor)}{selectedBand.asterisk && "*"}</strong></small>}
        {basis && <dl><div><dt>MRR recurrente ganado</dt><dd>{money(basis.mrr)}</dd></div><div><dt>Setup ÷ 12</dt><dd>{money(basis.otf / 12)}</dd></div></dl>}
      </article>
      <article>
        <h4>Tasa efectiva sobre ARR</h4>
        <strong>{rate === null ? "—" : percent(rate)}</strong>
        <small>Cada negocio usa la tasa base y factor de su Q de entrada a 6.2. {team ? "Define las tasas en el desglose por comercial." : "Consulta el factor de cada trimestre en el desglose."}</small>
      </article>
      <article>
        <h4>Base ARR estimada</h4>
        <strong>{money(result.base)}</strong>
        <small>MRR recurrente × 12; ARR validado reemplaza estimación cuando existe</small>
        {result.known < rows.length && <small>{result.known} de {rows.length} con base disponible</small>}
      </article>
      <article data-highlight="potential">
        <h4>Pendiente total{partial ? " parcial" : ""}</h4>
        <strong>{money(result.potential)}</strong>
        <small>Potencial de los negocios aún no marcados como comisionados</small>
      </article>
      <article data-highlight="unlocked">
        <h4>Desbloqueada estimada{partial ? " parcial" : ""}</h4>
        <strong>{money(result.unlocked)}</strong>
        <small>Primer MRR pagado + hitos cumplidos y elegibilidad sin observaciones</small>
      </article>
      <article>
        <h4>Por desbloquear o validar{partial ? " · parcial" : ""}</h4>
        <strong>{money(result.pending)}</strong>
        <small>Potencial menos desbloqueada</small>
      </article>
      <article data-highlight="paid">
        <h4>Ya comisionado</h4>
        <strong>{paidTotals.count === 0 ? money(0) : money(paidTotals.amount)}</strong>
        <small>{paidTotals.count} negocios marcados · estimación al marcar{paidTotals.missing > 0 ? ` · ${paidTotals.missing} sin monto` : ""}</small>
        <button type="button" className="cell-button" onClick={onPaidClick}>Ver comisionados</button>
      </article>
    </div>
    {summaries.some(summary => summary.band?.asterisk) &&
      <p className="pulse-section-context">* Desde 120% se estima con la tasa base por negocio. Finanzas liquida los aceleradores sobre el excedente.</p>}
    <p className="pulse-section-context">Cada negocio conserva su factor del trimestre de cierre. {result.verified} de {rows.length} bases validadas manualmente. {result.known < rows.length ? "Faltan bases USD. " : ""}{combined.missingGroups > 0 ? `${combined.missingGroups} grupos comercial/trimestre sin cálculo disponible por tasa, cuota o ARR. ` : ""}Estimación comercial, no liquidación de Finanzas.</p>
  </section>;
}
