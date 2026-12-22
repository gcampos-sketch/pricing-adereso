import { SERVICE_STARTED_STAGE, WON_STAGES } from "./commercial-outcomes";
import { commissionRate } from "./quarter-performance";
import { defaultPulsePeriod } from "./pulse-filter-defaults";
import { quotaStats, periodOfDate } from "./quota-eligibility";
import type { DealDTO } from "./pulse-types";

export const WON_COMMISSION_VERSION = 6;

export type CommissionFinancials = {
  contractValue: number | null;
  recurringMrr: number | null;
  currency: string | null;
};

export function commissionFinancialsOf(properties: Record<string, string | null | undefined>): CommissionFinancials {
  const currency = properties["deal_currency_code"]?.trim().toUpperCase();
  return {
    contractValue: commissionNumber(properties["hs_tcv"]),
    recurringMrr: commissionNumber(properties["amount"]),
    currency: currency && /^[A-Z]{3}$/.test(currency) ? currency : null,
  };
}

export function commissionNumber(raw?: string | null): number | null {
  if (!raw?.trim()) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function commissionTargetKey(account: string | null, scope: string): string | null {
  return account ? `commission-target/v1:${account}:${scope}` : null;
}

export function validCommissionTarget(raw: string) {
  const rate = commissionNumber(raw);
  return rate !== null && rate <= 100;
}

export function commissionForecast(
  deals: { ready: boolean; arr: number | null }[],
  attainment: number | null,
  target: number | null,
) {
  const band = commissionRate(attainment, 0);
  const rate = commissionRate(attainment, target);
  // Estimate the base payout per deal. Finance settles marginal accelerators at quarter close.
  const dealRate = rate?.asterisk ? commissionRate(100, target) : rate;
  const ready = deals.filter(deal => deal.ready);
  const pending = deals.filter(deal => !deal.ready);
  const verified = (items: typeof deals) => items.filter(deal => deal.arr !== null);
  const known = verified(deals).length;
  const ratePercent = dealRate?.rate ?? null;
  const estimate = (items: typeof deals) => {
    const available = verified(items);
    if (ratePercent === null || (items.length > 0 && !available.length)) return null;
    const annualBase = available.reduce((sum, deal) => sum + (deal.arr ?? 0), 0);
    return Math.round(annualBase * ratePercent) / 100;
  };
  return {
    band, appliedRate: dealRate?.rate ?? null, known,
    estimate: dealRate && known ? { ready: estimate(ready), pending: estimate(pending) } : null,
  };
}


export type CommissionEvidence = {
  projectType: string | null;
  contract: string | null;
  firstMrr: string | null;
};

export const commissionMilestones = [
  { key: "firstMrr", label: "Primer MRR pagado", weight: 15 },
  { key: "projectType", label: "Proyecto Solución", weight: 5 },
  { key: "contract", label: "Contrato firmado de 12 meses o más", weight: 80 },
] as const;

type MilestoneState = "Cumple" | "Pendiente" | "Sin dato" | "Por verificar";

const shortOrUnsigned = new Set([
  "NO COMENZADO",
  "Elaboración de contrato",
  "2. Contrato entregado a Comercial (Finanzas)",
  "3. Contrato enviado a Cliente (Comercial)",
  "4. En revisión de acuerdos",
  "Firmado 90 dias/ Licitacion",
  "Firmado 60 dias",
  "Firmado 30 dias",
]);

const pendingMrr = new Set([
  "0. No Comenzado (MRR)", "MRR 0", "Facturado MRR anticipado",
  "1. Nota Venta enviada (MRR)", "4. Factura enviada (MRR)",
  "2.1 Factura parcial enviada (MRR)", "3.1 Pago parcial recibido",
]);

function milestone(value: string | null | undefined, meets: boolean, pending: boolean): MilestoneState {
  if (!value) return "Sin dato";
  if (meets) return "Cumple";
  return pending ? "Pendiente" : "Por verificar";
}

export const commissionGroups = [
  { key: "ready", label: "3 hitos cumplidos" },
  { key: "paidWithGaps", label: "MRR pagado · faltan otros hitos" },
  { key: "awaitingPayment", label: "Primer MRR pendiente" },
  { key: "unverifiedPayment", label: "Pago por verificar" },
] as const;

export function evaluateCommission(evidence?: CommissionEvidence) {
  const { projectType, contract, firstMrr } = evidence ?? {};
  const states = {
    projectType: milestone(projectType, projectType === "Solución", projectType === "Piloto" || projectType === "PoC"),
    contract: milestone(contract, contract === "Firmado > 12 meses", shortOrUnsigned.has(contract ?? "")),
    firstMrr: milestone(firstMrr, firstMrr === "5. Pago recibido" || firstMrr === "Pagado MRR anticipado", pendingMrr.has(firstMrr ?? "")),
  };
  const progress = commissionMilestones.reduce((sum, item) => sum + (states[item.key] === "Cumple" ? item.weight : 0), 0);
  const unlockedWeight = states.firstMrr === "Cumple" ? progress : 0;
  const group = progress === 100 ? "ready" : states.firstMrr === "Cumple" ? "paidWithGaps"
    : states.firstMrr === "Pendiente" ? "awaitingPayment" : "unverifiedPayment";
  return { states, progress, unlockedWeight, group } as const;
}

export function shouldTrackServiceCommission(
  deal: { stageId: string; serviceStartDate?: string | null },
  group: ReturnType<typeof evaluateCommission>["group"],
) {
  return group === "ready" && (deal.stageId === SERVICE_STARTED_STAGE || Boolean(deal.serviceStartDate));
}


/** Same quarter-wide quota basis as the commercial dashboard; never a partial filtered rate. */
export type CommissionQuarterBasis = { quota: number; mrr: number; otf: number; attainment: number | null };
export type CommissionBases = Record<string, Record<string, CommissionQuarterBasis>>;

/** A user-verified USD ARR supersedes reported MRR; never assume currency or a missing amount. */
export function estimatedCommissionArr(financials?: CommissionFinancials, verified?: number | null) {
  if (verified != null && Number.isFinite(verified) && verified >= 0) return { arr: verified, verified: true };
  const mrr = financials?.recurringMrr;
  return { arr: financials?.currency === "USD" && mrr != null && Number.isFinite(mrr) && mrr >= 0 ? mrr * 12 : null, verified: false };
}

/** Potential is hypothetical; MRR payment gates all milestone payouts, plus eligibility evidence.
 * Round totals in cents; pending is strictly the residual of the estimated potential. */
export function commissionSummary(
  rows: { arr: number | null; verified: boolean; unlockedWeight: number; eligibilityConfirmed: boolean }[],
  attainment: number | null,
  target: number | null,
) {
  const rate = commissionForecast([], attainment, target);
  const known = rows.filter(row => row.arr !== null && Number.isFinite(row.arr) && row.arr >= 0);
  const base = known.length ? known.reduce((sum, row) => sum + row.arr!, 0) : null;
  const unlockedBase = known.filter(row => row.eligibilityConfirmed).reduce((sum, row) => sum + row.arr! * row.unlockedWeight / 100, 0);
  const cents = (arr: number) => Math.round(arr * rate.appliedRate! + Number.EPSILON);
  const possible = rate.appliedRate !== null && base !== null ? cents(base) : null;
  const unlocked = possible === null ? null : cents(unlockedBase);
  return { ...rate, base, known: known.length, verified: known.filter(row => row.verified).length,
    potential: possible === null ? null : possible / 100,
    unlocked: unlocked === null ? null : unlocked / 100,
    pending: possible === null || unlocked === null ? null : (possible - unlocked) / 100 };
}

/** Sum individual settlements, never calculate the team's payout from the team attainment. */
export function aggregateCommissionSummaries(summaries: ReturnType<typeof commissionSummary>[]) {
  const sum = (key: "base" | "potential" | "unlocked" | "pending") => {
    const known = summaries.flatMap(item => item[key] === null ? [] : [item[key]!]);
    return known.length ? Math.round(known.reduce((total, amount) => total + amount, 0) * 100) / 100 : null;
  };
  const priced = summaries.filter(item => item.potential !== null);
  const base = sum("base"), potential = sum("potential");
  return { base, potential, unlocked: sum("unlocked"), pending: sum("pending"),
    known: summaries.reduce((total, item) => total + item.known, 0),
    verified: summaries.reduce((total, item) => total + item.verified, 0),
    missingGroups: summaries.length - priced.length,
    effectiveRate: priced.length === summaries.length && base && potential !== null ? potential / base * 100 : null };
}

/** Sum the exact rounded values displayed per visible deal; unknown amounts remain unknown. */
export function commissionDetailTotals(rows: Pick<ReturnType<typeof commissionSummary>, "base" | "potential" | "unlocked">[]) {
  const total = (key: "base" | "potential" | "unlocked") => {
    const known = rows.filter(row => row[key] !== null);
    return { value: known.length ? known.reduce((sum, row) => sum + Math.round(row[key]! * 100), 0) / 100 : null,
      missing: rows.length - known.length };
  };
  return { base: total("base"), potential: total("potential"), unlocked: total("unlocked") };
}

/** The current won-stage population is independent of close dates and dashboard filters. */
export function commissionHistoryDeals<T extends { id: string; ownerId: string; stageId: string }>(deals: readonly T[], ownerId: string, paidIds: ReadonlySet<string> = new Set()): T[] {
  return [...new Map(deals.filter(deal => (WON_STAGES.has(deal.stageId) || paidIds.has(deal.id)) &&
    (ownerId === "team" || deal.ownerId === ownerId)).map(deal => [deal.id, deal])).values()];
}

export type CommissionPayment = { markedAt: string; estimatedAmount: number | null };
export function commissionPaymentKey(account: string | null, dealId: string, ownerId: string) {
  return account ? `commission-paid/v1:${encodeURIComponent(account)}:${encodeURIComponent(ownerId)}:${encodeURIComponent(dealId)}` : null;
}
export function readCommissionPayment(raw: string | null): CommissionPayment | null {
  try {
    if (!raw) return null;
    const item = JSON.parse(raw) as CommissionPayment;
    return typeof item.markedAt === "string" && Number.isFinite(Date.parse(item.markedAt)) &&
      (item.estimatedAmount === null || typeof item.estimatedAmount === "number" && Number.isFinite(item.estimatedAmount) && item.estimatedAmount >= 0) ? item : null;
  } catch { return null; }
}
export function commissionReadiness(group: ReturnType<typeof evaluateCommission>["group"], payment: CommissionPayment | null): "pending" | "ready" | "paid" {
  return payment ? "paid" : group === "ready" ? "ready" : "pending";
}
/** Counts and totals for the four clickable states, matching the displayed per-deal estimates.
 *  Missing prices remain unknown; only an empty population is a known zero.
 */
export function commissionStatusTotals(rows: readonly { status: ReturnType<typeof commissionReadiness>; estimate: number | null }[]) {
  const summarize = (population: typeof rows) => {
    const known = population.filter(row => row.estimate !== null);
    return { count: population.length, amount: !population.length ? 0 : known.length ? known.reduce((sum, row) => sum + Math.round(row.estimate! * 100), 0) / 100 : null, missing: population.length - known.length };
  };
  return {
    pending: summarize(rows.filter(row => row.status === "pending")),
    ready: summarize(rows.filter(row => row.status === "ready")),
    total: summarize(rows),
    paid: summarize(rows.filter(row => row.status === "paid")),
  };
}

/** Only the signed-contract milestone remains; report full unpaid potential and the distinct locked residual. */
export function commissionContractOnlyTotals(rows: readonly {
  status: ReturnType<typeof commissionReadiness>;
  states: ReturnType<typeof evaluateCommission>["states"];
  eligible: boolean;
  summary: Pick<ReturnType<typeof commissionSummary>, "potential" | "pending">;
}[]) {
  const population = rows.filter(row => row.status === "pending" && row.eligible &&
    row.states.firstMrr === "Cumple" && row.states.projectType === "Cumple" && row.states.contract === "Pendiente");
  const total = commissionStatusTotals(population.map(row => ({ status: row.status, estimate: row.summary.potential }))).total;
  const locked = commissionStatusTotals(population.map(row => ({ status: row.status, estimate: row.summary.pending }))).total;
  return { ...total, lockedAmount: locked.amount };
}

export function commissionPaidTotals(payments: readonly CommissionPayment[]) {
  const available = payments.filter(payment => payment.estimatedAmount !== null);
  return { count: payments.length, amount: available.length ? available.reduce((sum, item) => sum + Math.round(item.estimatedAmount! * 100), 0) / 100 : null, missing: payments.length - available.length };
}

/** Retain exactly the dashboard quota basis for current sellers; recover dated history
 * for former sellers not represented in the current-owner report buckets. */
export function historicalCommissionBases(
  quotas: Record<string, Record<string, number>>,
  data: Record<string, { owners: Record<string, { wonDeals: DealDTO[] }> }>,
  history: readonly DealDTO[],
): CommissionBases {
  const historyByPeriod = new Map<string, Map<string, DealDTO[]>>();
  for (const deal of commissionHistoryDeals(history, "team")) {
    if (!deal.ownerId || !Number.isFinite(Date.parse(deal.closeDateValue))) continue;
    const period = periodOfDate(deal.closeDateValue);
    const owners = historyByPeriod.get(period) ?? new Map<string, DealDTO[]>();
    const items = owners.get(deal.ownerId) ?? [];
    items.push(deal);
    owners.set(deal.ownerId, items);
    historyByPeriod.set(period, owners);
  }
  return Object.fromEntries([...new Set([...Object.keys(quotas), ...Object.keys(data), ...historyByPeriod.keys()])].map(period => {
    const former = historyByPeriod.get(period);
    const ownerIds = new Set([...Object.keys(quotas[period] ?? {}), ...Object.keys(data[period]?.owners ?? {}), ...(former?.keys() ?? [])]);
    return [period, Object.fromEntries([...ownerIds].map(id => {
      const quota = quotas[period]?.[id] ?? 0;
      const population = data[period]?.owners[id]?.wonDeals ?? former?.get(id);
      const stats = quotaStats(population ?? []);
      const attained = (stats.wonAmount + stats.wonOtf / 12) / quota * 100;
      return [id, {quota, mrr:stats.wonAmount, otf:stats.wonOtf,
        attainment: population && quota > 0 && Number.isFinite(attained) && attained >= 0 ? attained : null}];
    }))];
  }));
}

/** Use the recorded entry to E6.2 first, then E7 or E8 only if the earlier entry has no valid date.
 *  Do not substitute close date, creation date or a service-start estimate.
 */
export function commissionAttribution(entered?: Readonly<Record<string, string>>) {
  for (const stage of ["E6.2", "E7", "E8"] as const) {
    const date = entered?.[stage];
    if (date && Number.isFinite(Date.parse(date))) return { stage, date, period: periodOfDate(date) };
  }
  return null;
}

/** Commissions use the recorded entry period from commissionAttribution. Keep undated rows separate
 *  from annual selections, while preserving the all-history view.
 */
export type CommissionPeriodFilter = { year: string; quarter: string };

export function defaultCommissionPeriod(now: number): CommissionPeriodFilter {
  return defaultPulsePeriod(now);
}

export function commissionPeriodYear(filter: CommissionPeriodFilter, year: string, now: number): CommissionPeriodFilter {
  if (year === "all") return { year, quarter: "all" };
  return { year, quarter: filter.year === "all" ? defaultCommissionPeriod(now).quarter : filter.quarter };
}

export function commissionPeriodQuarter(filter: CommissionPeriodFilter, quarter: string): CommissionPeriodFilter {
  return quarter === "unknown" ? { year: "all", quarter } : { ...filter, quarter };
}

export function commissionPeriodYears(periods: readonly string[], now: number, selectedYear: string): string[] {
  const current = defaultCommissionPeriod(now).year;
  return [...new Set([current, selectedYear, ...periods.filter(period => /^\d{4}-Q[1-4]$/.test(period)).map(period => period.slice(0, 4))].filter(year => /^\d{4}$/.test(year)))].sort().reverse();
}

export function commissionPeriodScope(filter: CommissionPeriodFilter) {
  const { year, quarter: choice } = filter;
  const quarter = choice === "unknown" ? "" : year !== "all" && choice !== "all" ? `${year}-Q${choice}` : null;
  const label = quarter === "" ? "Sin fecha de atribución" : quarter ?? (year === "all" ? "Todos los Q" : `Año ${year}`);
  const matches = (period: string): boolean => quarter !== null ? period === quarter : year === "all" || period.startsWith(`${year}-Q`);
  const quotaPeriods = (periods: readonly string[]) => quarter === "" ? [] : quarter !== null ? [quarter] : periods.filter(matches);
  return { quarter, label, matches, quotaPeriods };
}
