import { SERVICE_STARTED_STAGE } from "./commercial-outcomes";
import { commissionRate } from "./quarter-performance";

export const WON_COMMISSION_VERSION = 5;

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
  { key: "projectType", label: "Proyecto Solución", weight: 5 },
  { key: "contract", label: "Contrato firmado de 12 meses o más", weight: 80 },
  { key: "firstMrr", label: "Primer MRR pagado", weight: 15 },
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
  const group = progress === 100 ? "ready" : states.firstMrr === "Cumple" ? "paidWithGaps"
    : states.firstMrr === "Pendiente" ? "awaitingPayment" : "unverifiedPayment";
  return { states, progress, group } as const;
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

/** Potential is hypothetical; amounts unlocked only with all three milestones plus eligibility evidence.
 * Round totals in cents; pending is strictly the residual of the estimated potential. */
export function commissionSummary(
  rows: { arr: number | null; verified: boolean; ready: boolean; eligibilityConfirmed: boolean }[],
  attainment: number | null,
  target: number | null,
) {
  const rate = commissionForecast([], attainment, target);
  const known = rows.filter(row => row.arr !== null && Number.isFinite(row.arr) && row.arr >= 0);
  const base = known.length ? known.reduce((sum, row) => sum + row.arr!, 0) : null;
  const unlockedBase = known.filter(row => row.ready && row.eligibilityConfirmed).reduce((sum, row) => sum + row.arr!, 0);
  const cents = (arr: number) => Math.round(arr * rate.appliedRate! + Number.EPSILON);
  const possible = rate.appliedRate !== null && base !== null ? cents(base) : null;
  const unlocked = possible === null ? null : cents(unlockedBase);
  return { ...rate, base, known: known.length, verified: known.filter(row => row.verified).length,
    potential: possible === null ? null : possible / 100,
    unlocked: unlocked === null ? null : unlocked / 100,
    pending: possible === null || unlocked === null ? null : (possible - unlocked) / 100 };
}
