import { describe, expect, test } from "bun:test";
import { MARCHA_BLANCA_STAGE, SERVICE_STARTED_STAGE } from "../src/lib/commercial-outcomes";
import { commissionFinancialsOf, commissionForecast, evaluateCommission, shouldTrackServiceCommission } from "../src/lib/won-commission";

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
  test("keeps an explicit zero contract and excludes a CRM-marked noncommissionable deal", () => {
    expect(commissionFinancialsOf({
      hs_tcv: "0", deal_currency_code: "clp", comisionable_: "false", motivo_de_no_comisionabilidad: "Renovación",
    })).toEqual({ contractValue: 0, currency: "CLP", eligible: false, exclusionReason: "Renovación" });
    expect(commissionFinancialsOf({ amount: "500", hs_tcv: " ", deal_currency_code: "" }))
      .toEqual({ contractValue: null, currency: null, eligible: null, exclusionReason: null });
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
