import { describe, expect, test } from "bun:test";
import { MARCHA_BLANCA_STAGE, SERVICE_STARTED_STAGE } from "../src/lib/commercial-outcomes";
import { commissionFinancialsOf, commissionForecast, commissionSummary, estimatedCommissionArr, evaluateCommission, shouldTrackServiceCommission } from "../src/lib/won-commission";

const complete = { projectType: "Solución", contract: "Firmado > 12 meses", firstMrr: "5. Pago recibido" };

describe("won deal commission milestones", () => {
  test("awards 100% for the three verified milestones, including an advance payment", () => {
    expect(evaluateCommission(complete)).toEqual({
      group: "ready",
      progress: 100,
      states: { projectType: "Cumple", contract: "Cumple", firstMrr: "Cumple" },
    });
    expect(evaluateCommission({ ...complete, firstMrr: "Pagado MRR anticipado" }).group).toBe("ready");
  });

  test("does not unlock payment for invoicing or partial payment at 85% progress", () => {
    for (const firstMrr of ["Facturado MRR anticipado", "3.1 Pago parcial recibido", "MRR 0"]) {
      expect(evaluateCommission({ ...complete, firstMrr })).toMatchObject({
        progress: 85, group: "awaitingPayment", states: { firstMrr: "Pendiente" },
      });
    }
  });

  test("separates a paid deal with other requirements outstanding from a ready deal", () => {
    expect(evaluateCommission({ ...complete, projectType: "Piloto", contract: "Firmado 30 dias" }))
      .toMatchObject({ progress: 15, group: "paidWithGaps" });
    expect(evaluateCommission({ ...complete, contract: "Firmado + Anexo Firmado" }))
      .toMatchObject({ progress: 20, states: { contract: "Por verificar" }, group: "paidWithGaps" });
  });

  test("keeps missing or unrecognized payment evidence separate from known pending payments", () => {
    expect(evaluateCommission()).toMatchObject({ progress: 0, group: "unverifiedPayment", states: { firstMrr: "Sin dato" } });
    expect(evaluateCommission({ ...complete, firstMrr: "Pago no verificado" }))
      .toMatchObject({ progress: 85, group: "unverifiedPayment", states: { firstMrr: "Por verificar" } });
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
  test("calculates from rate and annual base, with three milestones and eligibility gating unlock", () => {
    const result = commissionSummary([
      {arr:36000,verified:false,ready:true,eligibilityConfirmed:true},
      {arr:12000,verified:true,ready:true,eligibilityConfirmed:false},
      {arr:9000,verified:false,ready:false,eligibilityConfirmed:true},
    ],90.02,9.09);
    expect(result).toMatchObject({base:57000,known:3,verified:1,appliedRate:7.27,potential:4143.9,unlocked:2617.2,pending:1526.7});
  });
  test("does not invent rates, bases or a payable commission", () => {
    const rows = [{arr:12000,verified:false,ready:false,eligibilityConfirmed:true}, {arr:null,verified:false,ready:true,eligibilityConfirmed:true}];
    expect(commissionSummary(rows,80,null)).toMatchObject({base:12000,known:1,potential:null,unlocked:null,pending:null});
    expect(commissionSummary(rows,80,6.5)).toMatchObject({potential:624,unlocked:0,pending:624});
    expect(commissionSummary([{arr:null,verified:false,ready:true,eligibilityConfirmed:true}],80,6.5)).toMatchObject({base:null,potential:null,unlocked:null,pending:null});
  });
});

test("headline uses the same exact attainment bands as the existing factor chip", () => {
  const rows = [{arr:12000,verified:true,ready:true,eligibilityConfirmed:true}];
  expect(commissionSummary(rows,50,9.09)).toMatchObject({band:{factor:0.512},appliedRate:4.65,potential:558});
  expect(commissionSummary(rows,60,9.09)).toMatchObject({band:{factor:0.64},appliedRate:5.82,potential:698.4});
  expect(commissionSummary(rows,50,null)).toMatchObject({band:{factor:0.512},appliedRate:null,potential:null});
  expect(commissionSummary(rows,120,9.09)).toMatchObject({band:{factor:1.2,asterisk:true},appliedRate:9.09,potential:1090.8});
});
