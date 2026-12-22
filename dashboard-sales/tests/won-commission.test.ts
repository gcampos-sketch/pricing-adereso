import { describe, expect, test } from "bun:test";
import { DEAL_WARNING_STAGE, PROJECT_DEVELOPMENT_STAGE, MARCHA_BLANCA_STAGE, SERVICE_STARTED_STAGE } from "../src/lib/commercial-outcomes";
import { aggregateCommissionSummaries, commissionFinancialsOf, commissionDetailTotals, commissionHistoryDeals, defaultCommissionPeriod, commissionPeriodYear, commissionPeriodQuarter, commissionPeriodYears, commissionPeriodScope, commissionAttribution, historicalCommissionBases, commissionPaymentKey, readCommissionPayment, commissionReadiness, commissionPaidTotals, commissionContractOnlyTotals, commissionStatusTotals, commissionForecast, commissionSummary, commissionTargetKey, estimatedCommissionArr, evaluateCommission, shouldTrackServiceCommission, validCommissionTarget } from "../src/lib/won-commission";

const complete = { projectType: "Solución", contract: "Firmado > 12 meses", firstMrr: "5. Pago recibido" };

test("saved commission base is isolated per account and seller, not per quarter", () => {
  const key = commissionTargetKey("seller@example.com", "123");
  expect(key).toBe("commission-target/v1:seller@example.com:123");
  expect(commissionTargetKey("seller@example.com", "456")).not.toBe(key);
  expect(commissionTargetKey("other@example.com", "123")).not.toBe(key);
  expect(commissionTargetKey(null, "123")).toBeNull();
  for (const raw of ["0", "6.25", "100"]) expect(validCommissionTarget(raw)).toBe(true);
  for (const raw of ["", "-1", "101", "NaN"]) expect(validCommissionTarget(raw)).toBe(false);
});

describe("won deal commission milestones", () => {
  test("awards 100% for the three verified milestones, including an advance payment", () => {
    expect(evaluateCommission(complete)).toEqual({
      group: "ready",
      progress: 100,
      unlockedWeight: 100,
      states: { projectType: "Cumple", contract: "Cumple", firstMrr: "Cumple" },
    });
    expect(evaluateCommission({ ...complete, firstMrr: "Pagado MRR anticipado" }).group).toBe("ready");
  });

  test("does not unlock payment for invoicing or partial payment at 85% progress", () => {
    for (const firstMrr of ["Facturado MRR anticipado", "3.1 Pago parcial recibido", "MRR 0"]) {
      expect(evaluateCommission({ ...complete, firstMrr })).toMatchObject({
        progress: 85, unlockedWeight: 0, group: "awaitingPayment", states: { firstMrr: "Pendiente" },
      });
    }
  });

  test("separates a paid deal with other requirements outstanding from a ready deal", () => {
    expect(evaluateCommission({ ...complete, projectType: "Piloto", contract: "Firmado 30 dias" }))
      .toMatchObject({ progress: 15, unlockedWeight: 15, group: "paidWithGaps" });
    expect(evaluateCommission({ ...complete, contract: "Firmado + Anexo Firmado" }))
      .toMatchObject({ progress: 20, unlockedWeight: 20, states: { contract: "Por verificar" }, group: "paidWithGaps" });
    expect(evaluateCommission({ ...complete, projectType: "Piloto" }).unlockedWeight).toBe(95);
  });

  test("keeps missing or unrecognized payment evidence separate from known pending payments", () => {
    expect(evaluateCommission()).toMatchObject({ progress: 0, group: "unverifiedPayment", states: { firstMrr: "Sin dato" } });
    expect(evaluateCommission({ ...complete, firstMrr: "Pago no verificado" }))
      .toMatchObject({ progress: 85, unlockedWeight: 0, group: "unverifiedPayment", states: { firstMrr: "Por verificar" } });
  });

  test("tracks deals with all three milestones and either a service date or stage 8", () => {
    const ready = evaluateCommission(complete).group;
    const paidWithGaps = evaluateCommission({ ...complete, contract: null }).group;
    const scheduled = { stageId: MARCHA_BLANCA_STAGE, serviceStartDate: "2026-12-15" };
    const inService = { stageId: SERVICE_STARTED_STAGE, serviceStartDate: null };
    expect(shouldTrackServiceCommission(scheduled, ready)).toBe(true);
    expect(shouldTrackServiceCommission(inService, ready)).toBe(true);
    expect(shouldTrackServiceCommission({ ...scheduled, stageId: SERVICE_STARTED_STAGE }, ready)).toBe(true);
    expect(shouldTrackServiceCommission({ ...scheduled, serviceStartDate: null }, ready)).toBe(false);
    expect(shouldTrackServiceCommission(scheduled, paidWithGaps)).toBe(false);
    expect(shouldTrackServiceCommission(inService, "awaitingPayment")).toBe(false);
  });
});

describe("commission outlook", () => {
  test("keeps an explicit zero contract and ignores the SDR commission property", () => {
    expect(commissionFinancialsOf({
      hs_tcv: "0", deal_currency_code: "clp", comisionable_: "false", motivo_de_no_comisionabilidad: "Renovación",
    })).toEqual({ contractValue: 0, recurringMrr: null, currency: "CLP" });
    expect(commissionFinancialsOf({ amount: "500", hs_tcv: " ", deal_currency_code: "" }))
      .toEqual({ contractValue: null, recurringMrr: 500, currency: null });
  });

  test("uses the upper attainment band at the threshold and applies it only to verified ARR", () => {
    expect(commissionForecast([
      { ready: true, arr: 12_000 }, { ready: false, arr: 8_000 }, { ready: false, arr: null },
    ], 80, 6.5)).toMatchObject({
      band: { from: 80, factor: 0.8 },
      known: 2,
      appliedRate: 5.2,
      estimate: { ready: 624, pending: 416 },
    });
    expect(commissionForecast([{ ready: true, arr: 12_000 }], null, 6.5).estimate).toBeNull();
    expect(commissionForecast([{ ready: true, arr: 12_000 }], 80, null).estimate).toBeNull();
    expect(commissionForecast([{ ready: true, arr: null }], 80, 6.5).estimate).toBeNull();
  });

  test("caps the deal rate at base for accelerators and preserves an unknown subtotal", () => {
    expect(commissionForecast([
      { ready: true, arr: null }, { ready: false, arr: 18_000 },
    ], 150, 6.5)).toMatchObject({
      band: { from: 150, factor: 1.5, asterisk: true },
      known: 1,
      appliedRate: 6.5,
      estimate: { ready: null, pending: 1170 },
    });
  });
});


describe("quarter commission headline", () => {
  test("annualizes USD recurring MRR, never setup, and retains a verified override", () => {
    const finance = commissionFinancialsOf({amount:"4750", otf:"2400", deal_currency_code:"USD"});
    expect(estimatedCommissionArr(finance)).toEqual({arr:57000, verified:false});
    expect(estimatedCommissionArr(finance, 56000)).toEqual({arr:56000, verified:true});
    expect(estimatedCommissionArr(commissionFinancialsOf({amount:"100",deal_currency_code:"CLP"})).arr).toBeNull();
    expect(estimatedCommissionArr(commissionFinancialsOf({deal_currency_code:"USD"})).arr).toBeNull();
  });
  test("calculates from rate and annual base, with payment and eligibility gating unlock", () => {
    const result = commissionSummary([
      {arr:36000,verified:false,unlockedWeight:100,eligibilityConfirmed:true},
      {arr:12000,verified:true,unlockedWeight:100,eligibilityConfirmed:false},
      {arr:9000,verified:false,unlockedWeight:20,eligibilityConfirmed:true},
    ],90.02,9.09);
    expect(result).toMatchObject({base:57000,known:3,verified:1,appliedRate:7.27,potential:4143.9,unlocked:2748.06,pending:1395.84});
  });
  test("does not invent rates, bases or a payable commission", () => {
    const rows = [{arr:12000,verified:false,unlockedWeight:0,eligibilityConfirmed:true}, {arr:null,verified:false,unlockedWeight:100,eligibilityConfirmed:true}];
    expect(commissionSummary(rows,80,null)).toMatchObject({base:12000,known:1,potential:null,unlocked:null,pending:null});
    expect(commissionSummary(rows,80,6.5)).toMatchObject({potential:624,unlocked:0,pending:624});
    expect(commissionSummary([{arr:null,verified:false,unlockedWeight:100,eligibilityConfirmed:true}],80,6.5)).toMatchObject({base:null,potential:null,unlocked:null,pending:null});
  });
  test("a paid solution unlocks 20% without contract; contract alone unlocks zero without payment", () => {
    const rows = [
      {arr:12000,verified:false,unlockedWeight:evaluateCommission({...complete, contract:null}).unlockedWeight,eligibilityConfirmed:true},
      {arr:12000,verified:false,unlockedWeight:evaluateCommission({...complete, firstMrr:null}).unlockedWeight,eligibilityConfirmed:true},
    ];
    expect(commissionSummary(rows,80,6.5)).toMatchObject({potential:1248,unlocked:124.8,pending:1123.2});
  });
  test("team totals sum per-seller settlement and reveal missing rates", () => {
    const rows = [{arr:12000,verified:false,unlockedWeight:20,eligibilityConfirmed:true}];
    const a = commissionSummary(rows,80,6.5), b = commissionSummary(rows,100,10), missing = commissionSummary(rows,80,null);
    expect(aggregateCommissionSummaries([a,b])).toMatchObject({base:24000,potential:1824,unlocked:364.8,pending:1459.2,effectiveRate:7.6,missingGroups:0});
    expect(aggregateCommissionSummaries([a,b,missing])).toMatchObject({base:36000,potential:1824,missingGroups:1,effectiveRate:null});
  });
});

test("headline uses the same exact attainment bands as the existing factor chip", () => {
  const rows = [{arr:12000,verified:true,unlockedWeight:100,eligibilityConfirmed:true}];
  expect(commissionSummary(rows,50,9.09)).toMatchObject({band:{factor:0.512},appliedRate:4.65,potential:558});
  expect(commissionSummary(rows,60,9.09)).toMatchObject({band:{factor:0.64},appliedRate:5.82,potential:698.4});
  expect(commissionSummary(rows,50,null)).toMatchObject({band:{factor:0.512},appliedRate:null,potential:null});
  expect(commissionSummary(rows,120,9.09)).toMatchObject({band:{factor:1.2,asterisk:true},appliedRate:9.09,potential:1090.8});
});

test("detail totals sum the visible rounded amounts and expose missing estimates", () => {
  const rows = [
    { base: 1200, potential: 36.86, unlocked: 7.37 },
    { base: 2000, potential: 61.44, unlocked: 0 },
    { base: 300, potential: null, unlocked: null },
    { base: null, potential: null, unlocked: null },
  ];
  expect(commissionDetailTotals(rows)).toEqual({
    base: { value: 3500, missing: 1 },
    potential: { value: 98.30, missing: 2 },
    unlocked: { value: 7.37, missing: 2 },
  });
  expect(commissionDetailTotals([]).potential.value).toBeNull();
});

test("historical commissions carry won deals in all stages without a close date or quarter filter", () => {
  const deals = [
    { id:"1", ownerId:"a", stageId: DEAL_WARNING_STAGE, closeDateValue:"2025-02-01" },
    { id:"2", ownerId:"a", stageId: PROJECT_DEVELOPMENT_STAGE, closeDateValue:"" },
    { id:"3", ownerId:"a", stageId: MARCHA_BLANCA_STAGE, closeDateValue:"2025-10-01" },
    { id:"4", ownerId:"a", stageId: SERVICE_STARTED_STAGE, closeDateValue:"2024-10-01" },
    { id:"5", ownerId:"b", stageId: SERVICE_STARTED_STAGE, closeDateValue:"2026-12-01" },
    { id:"6", ownerId:"a", stageId:"lost", closeDateValue:"2025-01-01" },
  ];
  expect(commissionHistoryDeals([...deals, deals[0]!], "a").map(x=>x.id)).toEqual(["1","2","3","4"]);
  expect(commissionHistoryDeals(deals, "team").map(x=>x.id)).toEqual(["1","2","3","4","5"]);
  expect(commissionHistoryDeals(deals, "a", new Set(["6"])).map(x=>x.id)).toEqual(["1","2","3","4","6"]);
});

test("manual paid tracking only moves confirmed marks, is reversible, and freezes an estimated amount", () => {
  const payment = {markedAt:"2026-12-21T15:00:00Z", estimatedAmount:123.45};
  expect(commissionReadiness("awaitingPayment", null)).toBe("pending");
  expect(commissionReadiness("paidWithGaps", null)).toBe("pending");
  expect(commissionReadiness("ready", null)).toBe("ready");
  expect(commissionReadiness("ready", payment)).toBe("paid");
  expect(commissionReadiness("awaitingPayment", payment)).toBe("paid");
  expect(commissionReadiness("ready", null)).toBe("ready");
  expect(readCommissionPayment(JSON.stringify(payment))).toEqual(payment);
  expect(readCommissionPayment('{"markedAt":"invalid","estimatedAmount":0}')).toBeNull();
  expect(readCommissionPayment('{"markedAt":"2026-12-21","estimatedAmount":-1}')).toBeNull();
  expect(commissionPaidTotals([payment, {...payment, estimatedAmount:null}])).toEqual({count:2, amount:123.45, missing:1});
  expect(commissionPaymentKey("one@adere.so", "1", "a")).not.toBe(commissionPaymentKey("two@adere.so", "1", "a"));
  expect(commissionPaymentKey("one@adere.so", "1", "a")).not.toBe(commissionPaymentKey("one@adere.so", "1", "b"));
  expect(commissionPaymentKey(null,"1","a")).toBeNull();
});


test("historical factor uses former seller's won deals and never assumes missing history means zero", () => {
  const deal = {id:"old",ownerId:"former",stageId:SERVICE_STARTED_STAGE,closeDateValue:"2025-10-01",amountValue:400,otfValue:1200,dealType:"Nuevo negocio",productToHire:"Studio",segment:"Inbound"} as import("../src/lib/pulse-types").DealDTO;
  const quotas = {"2025-Q4": { former: 1000, unknown: 1000, current: 1000 }};
  const data = {"2025-Q4": {owners:{current:{wonDeals:[]}}}};
  const result = historicalCommissionBases(quotas, data, [deal, deal]);
  expect(result["2025-Q4"]?.former).toEqual({quota:1000,mrr:400,otf:1200,attainment:50});
  expect(result["2025-Q4"]?.unknown?.attainment).toBeNull();
  expect(result["2025-Q4"]?.current?.attainment).toBe(0);
  expect(historicalCommissionBases({}, {}, [deal])["2025-Q4"]?.former?.attainment).toBeNull();
});

test("commission filters default to the actual Coyhaique year and Q even across UTC boundary", () => {
  const now = Date.parse("2027-01-01T01:00:00Z");
  expect(defaultCommissionPeriod(now)).toEqual({year:"2026", quarter:"4"});
  expect(defaultCommissionPeriod(Date.parse("2027-01-01T12:00:00Z"))).toEqual({year:"2027", quarter:"1"});
  expect(commissionPeriodYears(["2025-Q3", "2027-Q1", "", "invalid"], now, "2024")).toEqual(["2027","2026","2025","2024"]);
});

test("commission period dropdowns keep exact entry Q, annual history and undated records distinct", () => {
  const now = Date.parse("2026-12-21T12:00:00Z");
  const periods = ["2025-Q4", "2026-Q1", "2026-Q4", "2027-Q1"];
  const initial = defaultCommissionPeriod(now);
  const exact = commissionPeriodScope(initial);
  expect(exact.quarter).toBe("2026-Q4");
  expect(periods.filter(exact.matches)).toEqual(["2026-Q4"]);
  expect(exact.quotaPeriods(periods)).toEqual(["2026-Q4"]);
  const annual = commissionPeriodScope(commissionPeriodQuarter(initial, "all"));
  expect(annual.label).toBe("Año 2026");
  expect([...periods, ""].filter(annual.matches)).toEqual(["2026-Q1","2026-Q4"]);
  expect(annual.quotaPeriods(periods)).toEqual(["2026-Q1","2026-Q4"]);
  const history = commissionPeriodYear(initial, "all", now);
  expect([...periods, ""].filter(commissionPeriodScope(history).matches)).toEqual([...periods, ""]);
  const unknown = commissionPeriodQuarter(initial, "unknown");
  expect(unknown).toEqual({year:"all", quarter:"unknown"});
  expect([...periods, ""].filter(commissionPeriodScope(unknown).matches)).toEqual([""]);
  expect(commissionPeriodScope(unknown).quotaPeriods(periods)).toEqual([]);
  expect(commissionPeriodYear(unknown, "2025", now)).toEqual({year:"2025",quarter:"4"});
  expect(commissionPeriodYear(initial, "2025", now)).toEqual({year:"2025",quarter:"4"});
});

test("clickable commission states sum the same deal estimates and retain unknown amounts", () => {
  const rows = [
    {status:"pending" as const, estimate: 12.34},
    {status:"pending" as const, estimate:null},
    {status:"ready" as const, estimate:0},
    {status:"paid" as const, estimate:25.67},
    {status:"paid" as const, estimate:null},
  ];
  expect(commissionStatusTotals(rows)).toEqual({
    pending:{count:2, amount:12.34, missing:1},
    ready:{count:1, amount:0, missing:0},
    total:{count:5, amount:38.01, missing:2},
    paid:{count:2, amount:25.67, missing:1},
  });
  expect(commissionStatusTotals([{status:"pending",estimate:null}]).pending).toEqual({count:1,amount:null,missing:1});
  expect(commissionStatusTotals([]).total).toEqual({count:0,amount:0,missing:0});
});


test("contract-only commission totals count only eligible unpaid deals with payment and solution confirmed, separating total unpaid potential and locked residual", () => {
  const row = (evidence: typeof complete, pending: number | null, status: "pending" | "ready" | "paid" = "pending", eligible = true) => ({
    states: evaluateCommission(evidence).states, summary: { pending, potential: pending === null ? null : Math.round(pending / .8 * 100) / 100 }, status, eligible,
  });
  const contract = { ...complete, contract: "Elaboración de contrato" };
  expect(commissionContractOnlyTotals([
    row(contract, 80.12), row({ ...contract, contract: "Firmado 30 dias" }, 20.32), row(contract, null),
    row({ ...contract, firstMrr: "4. Factura enviada (MRR)" }, 500),
    row({ ...contract, projectType: "Piloto" }, 500), row({ ...contract, contract: "Firmado + Anexo Firmado" }, 500),
    row(contract, 500, "paid"), row(contract, 500, "pending", false), row(complete, 0, "ready"),
  ])).toEqual({ count: 3, amount: 125.55, missing: 1, lockedAmount: 100.44 });
  expect(commissionContractOnlyTotals([])).toEqual({ count: 0, amount: 0, missing: 0, lockedAmount: 0 });
  expect(commissionContractOnlyTotals([row(contract, null)])).toEqual({ count: 1, amount: null, missing: 1, lockedAmount: null });
});


test("commission attribution prefers E6.2, falls back to recorded E7 then E8, and never guesses a date", () => {
  const e62 = "2025-12-15T12:00:00Z", e7 = "2026-01-15T12:00:00Z", e8 = "2026-04-15T12:00:00Z";
  expect(commissionAttribution({"E6.2": e62, E7: e7, E8: e8})).toEqual({stage:"E6.2", date:e62, period:"2025-Q4"});
  expect(commissionAttribution({E7: e7, E8: e8})).toEqual({stage:"E7", date:e7, period:"2026-Q1"});
  expect(commissionAttribution({"E6.2": "invalid", E7: "invalid", E8: e8})).toEqual({stage:"E8", date:e8, period:"2026-Q2"});
  expect(commissionAttribution({E8: e8})).toEqual({stage:"E8", date:e8, period:"2026-Q2"});
  expect(commissionAttribution({E6: e62, E7: "", E8: "invalid"})).toBeNull();
  expect(commissionAttribution()).toBeNull();
  const scope = commissionPeriodScope({year:"2026",quarter:"1"});
  expect(scope.matches(commissionAttribution({E7: e7, E8: e8})!.period)).toBe(true);
  expect(scope.matches(commissionAttribution({"E6.2": e62, E7: e7})!.period)).toBe(false);
  expect(commissionPeriodScope({year:"all",quarter:"unknown"}).label).toBe("Sin fecha de atribución");
});
