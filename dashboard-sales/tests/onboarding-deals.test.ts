import { describe, expect, test } from "bun:test";
import { compactOnboardingBillingLabel, dealPortalStatus, portalActivityNote, expectedStartStatus, fiscalStatus, rolloutMilestones, stageFor, isCredentialsEmail, onboardKind, onboardingAgeStatus, onboardingBillingStatus, onboardingFastTrack, onboardingNoteType, onboardingStage, onboardingWarningAlerts, onboardingWarningContext, shouldActOnGhosting, warningUnblockDetails, type OnboardingDeal } from "../src/lib/onboarding-deals";

describe("E6 onboarding", () => {
  test("uses the exact native deal type and fiscal confirmation", () => {
    expect(onboardKind("newbusiness")).toBe("Cliente nuevo");
    expect(fiscalStatus("newbusiness", "true")).toBe("received");
    expect(fiscalStatus("newbusiness", null)).toBe("unknown");
    expect(fiscalStatus("Upsell (mas de los mismo)", "false")).toBe("optional");
    expect(fiscalStatus("Cross sell (producto nuevo)", "false")).toBe("pending");
  });

  test("does not treat drafts, forwarded threads or notes about sending as evidence", () => {
    const subject = "Tus credenciales para el portal Adereso";
    expect(isCredentialsEmail(subject, "EMAIL", "SENT")).toBe(true);
    expect(isCredentialsEmail(subject, "EMAIL", "DRAFT")).toBe(false);
    expect(isCredentialsEmail("RE: " + subject, "INCOMING_EMAIL", "SENT")).toBe(false);
    expect(onboardingNoteType("Pendiente enviar credenciales y subir documentación")).toBeNull();
    expect(onboardingNoteType("✉️ Correo enviado desde CRM SP Tipo: Credenciales del portal cliente Asunto: Acceso")).toBeNull();
    expect(onboardingNoteType("✉️ Correo enviado desde CRM SP Tipo: Credenciales del portal cliente Asunto: Acceso ID del mensaje: test123")).toBe("credentials");
    expect(onboardingNoteType("✉️ Correo enviado desde CRM SP Tipo: Recordatorio onboarding documentation día hábil 5 Asunto: Documentos ID del mensaje: id456")).toBe("reminder");
    expect(onboardingNoteType("🌐 Actividad en Portal Cliente Acción: Cliente subió un archivo de documentación Proyecto: Ejemplo")).toBe("uploaded");
  });

  test("uses positive evidence before age and keeps incomplete reads unknown", () => {
    const row = {
      age: 0, checkedEmails: true, checkedNotes: true, fiscal: "optional",
      portalStep: null, enteredWarning: null,
    } as OnboardingDeal;
    expect(onboardingStage(row)).toBe("Recién ganado");
    expect(onboardingStage({ ...row, checkedNotes: false })).toBe("Avance sin confirmar");
    expect(onboardingStage({ ...row, fiscal: "received" })).toBe("Datos fiscales recibidos");
    expect(onboardingStage({ ...row, portalStep: "Completado" })).toBe("Portal completado");
  });

  test("requires a recorded ghosting reason and more than 20 days in Warning", () => {
    expect(shouldActOnGhosting(["Otro", "Ghosting en QA"], 21)).toBe(true);
    expect(shouldActOnGhosting(["Ghosting en desarrollo"], 20)).toBe(false);
    expect(shouldActOnGhosting(["Ghosting en desarrollo"], null)).toBe(false);
    expect(shouldActOnGhosting(["Pago setup pendiente"], 45)).toBe(false);
  });
});

test("uses separate age thresholds for E6 and Warning and leaves unverified ages neutral", () => {
  expect([0, 2, 3, 6, 7, 30].map(days => onboardingAgeStatus("kickoff", days)))
    .toEqual(["recent", "recent", "review", "review", "priority", "priority"]);
  expect([0, 6, 7, 29, 30].map(days => onboardingAgeStatus("warning", days)))
    .toEqual(["recent", "recent", "review", "review", "priority"]);
  for (const days of [null, -1, 0.5, NaN]) {
    expect(onboardingAgeStatus("kickoff", days)).toBe("unknown");
    expect(onboardingAgeStatus("warning", days)).toBe("unknown");
  }
});

test("surfaces SSPP for Otro and preserves specific CRM reasons and distinct cohorts", () => {
  const alert = "Kick off pendiente (si es un error actualizar etapa)";
  expect(onboardingWarningContext({ warningReasons: ["Otro"], ssppAlert: alert })).toEqual({
    reasons: [], sspp: alert, hasOther: true, groups: ["Kick off pendiente"],
  });
  expect(onboardingWarningContext({
    warningReasons: ["Ghosting en QA", "Ghosting en desarrollo", "Kick off pendiente", "Otro"], ssppAlert: alert,
  }).groups).toEqual(["Ghosting", "Kick off pendiente"]);
  expect(onboardingWarningContext({ warningReasons: ["Pago setup pendiente"], ssppAlert: alert })).toMatchObject({
    groups: ["Pago setup pendiente"], sspp: null,
  });
  expect(onboardingWarningContext({ warningReasons: [], ssppAlert: "Aún no ha llegado a kick off" }).groups)
    .toEqual(["Kick off pendiente"]);
  for (const text of ["Kick off realizado", "Sin ghosting", "Cliente respondió y se agendó el kick off"]) {
    expect(onboardingWarningContext({ warningReasons: ["Otro"], ssppAlert: text }).groups)
      .toEqual(["Otros motivos"]);
  }
  expect(onboardingWarningContext({ warningReasons: [], ssppAlert: " " }).groups).toEqual(["Sin motivo registrado"]);
});

test("shows a pending kick off and specific finance alerts alongside a different warning reason", () => {
  const alerts = onboardingWarningAlerts({
    warningReasons: ["Pago setup pendiente"],
    ssppAlert: "Kick off pendiente (si es un error actualizar etapa)",
    financeAlerts: ["Deal en warning", "Filial de facturacion indeterminada"],
  });
  expect(alerts).toEqual({
    kickoff: true,
    sspp: "Kick off pendiente (si es un error actualizar etapa)",
    finance: ["Filial de facturacion indeterminada"],
  });
  expect(onboardingWarningAlerts({ warningReasons: ["Kick off pendiente"], ssppAlert: null, financeAlerts: [] }).kickoff).toBe(true);
  expect(onboardingWarningAlerts({ warningReasons: [], ssppAlert: "Kick off realizado", financeAlerts: [] }).kickoff).toBe(false);
});

test("billing distinguishes CRM statuses, partial payments and an available invoice reference", () => {
  expect(onboardingBillingStatus("Sin setup", "F-11")).toBe("Sin setup");
  expect(onboardingBillingStatus("MRR 0", null)).toBe("MRR 0");
  expect(onboardingBillingStatus(null, "F-11")).toBe("Folio registrado");
  expect(onboardingBillingStatus(null, " ")).toBeNull();
  expect(compactOnboardingBillingLabel("Factura enviada (Setup parcial)")).toBe("Factura parcial enviada");
  expect(compactOnboardingBillingLabel("Pago recibido (Setup parcial)")).toBe("Pago parcial recibido");
  expect(compactOnboardingBillingLabel("Pago recibido (Setup completo)")).toBe("Pago recibido");
  expect(compactOnboardingBillingLabel("Pagado MRR anticipado")).toBe("Pagado anticipado");
  expect(compactOnboardingBillingLabel("4. Factura enviada (MRR)")).toBe("Factura enviada");
  expect(compactOnboardingBillingLabel("Facturación especial")).toBe("Facturación especial");
});

test("only marks exact Desk license upsells or conversation packs, with a strict 24 hour boundary", () => {
  const at = "2026-12-01T13:00:00Z";
  const oneDay = Date.parse("2026-12-02T13:00:00Z");
  const upsell = "Upsell (mas de los mismo)";
  expect(onboardingFastTrack(["Desk (Licencia adicional)"], upsell, at, oneDay))
    .toEqual({ kind: "desk-licenses", overOneDay: false });
  expect(onboardingFastTrack(["Desk", "Studio Agent"], "newbusiness", at, oneDay + 1))
    .toEqual({ kind: "conversation-packs", overOneDay: true });
  expect(onboardingFastTrack(["Studio Agent"], null, null, oneDay))
    .toEqual({ kind: "conversation-packs", overOneDay: null });
  expect(onboardingFastTrack(["Desk"], null, "2026-12-03T13:00:00Z", oneDay))
    .toEqual({ kind: "conversation-packs", overOneDay: null });
  expect(onboardingFastTrack(["Desk (Licencia adicional)"], "newbusiness", at, oneDay + 1)).toBeNull();
  for (const products of [[], ["Desk+Studio"], ["Desk", "Desarrollo custom"], ["Desk", "Desk (Licencia adicional)"], ["Studio Agent", "Billetera Adereso-Meta"]]) {
    expect(onboardingFastTrack(products, upsell, at, oneDay + 1)).toBeNull();
  }
});

describe("Marcha blanca", () => {
  test("uses the native E7 stage and only classifies dates recorded on the deal", () => {
    expect(stageFor("rollout")).toBe("171385868");
    expect(expectedStartStatus(null, "2026-12-01")).toBe("missing");
    expect(expectedStartStatus("2026-11-30", "2026-12-01")).toBe("overdue");
    expect(expectedStartStatus("2026-12-01", "2026-12-01")).toBe("today");
    expect(expectedStartStatus("2026-12-02", "2026-12-01")).toBe("scheduled");
  });

  test("keeps documented milestones in order through E7 and excludes later reentries", () => {
    const entries = [
      { label: "Desarrollo", at: "2026-12-01T12:00:00.000Z" },
      { label: "Piloto", at: null },
      { label: "Ganado", at: "2026-10-31T18:30:00.000Z" },
      { label: "Inicio anterior", at: "2026-11-03T11:30:00.000Z" },
    ];
    expect(rolloutMilestones("2026-11-20T12:00:00.000Z", entries)).toEqual([entries[2], entries[3]]);
    expect(rolloutMilestones(null, entries)).toEqual([]);
  });
});

test("Warning shows native unblock evidence before suggestions without inventing steps for unknown reasons", () => {
  const base = { warningReasons: ["Ghosting en QA"], ssppAlert: null };
  const suggested = warningUnblockDetails(base);
  expect(suggested.recorded).toEqual([]);
  expect(suggested.suggested[0]).toContain("QA");
  const recorded = warningUnblockDetails({ ...base, warningUnblock: {
    blocker: "Validar accesos", aderesoPending: null, customerPending: "Validar accesos",
    nextParty: "Cliente", milestone: null, commercialNextStep: "Agendar validación",
  } });
  expect(recorded).toEqual({
    recorded: [
      { label: "Pendiente del cliente", value: "Validar accesos" },
      { label: "Próximo paso · HubSpot", value: "Agendar validación" },
    ], suggested: [], nextParty: "Cliente",
  });
  expect(warningUnblockDetails({ warningReasons: ["Otro"], ssppAlert: null }).suggested).toEqual([]);
  expect(warningUnblockDetails({ warningReasons: [], ssppAlert: "Kick off pendiente de confirmación" }).suggested[0]).toContain("kick off");
});

test("preserves the fiscal boolean and the native portal stage without inferring completeness", () => {
  expect(dealPortalStatus({ datos_fiscales_recibidos: "false", adobo_etapa_actual_portal_cliente: "Kickoff", adobo_dias_en_etapa_actual: "0" }))
    .toEqual({ fiscalReceived: false, fiscalDetailsPresent: null, step: "Kickoff", daysInStep: 0 });
  expect(dealPortalStatus({ datos_fiscales_recibidos: "true", adobo_etapa_actual_portal_cliente: "Completado" }))
    .toEqual({ fiscalReceived: true, fiscalDetailsPresent: null, step: "Completado", daysInStep: null });
  expect(dealPortalStatus({ adobo_dias_en_etapa_actual: "-4" }))
    .toEqual({ fiscalReceived: null, fiscalDetailsPresent: null, step: null, daysInStep: null });
});

test("uses the CRM SSPP activity heading and the exact action line, discarding note details", () => {
  const heading = "🌐 Actividad en Portal Cliente\n";
  expect(portalActivityNote(heading + "Acción: Cliente subió documentación de APIs\nUsuario: privado")).toBe("Carga de documentación de APIs");
  expect(portalActivityNote(heading + "Acción: Cliente subió un adjunto de QA")).toBe("Carga de un adjunto de QA");
  expect(portalActivityNote(heading + "Acción: Cliente completó algo\nComentario: Cliente subió un adjunto de QA")).toBeNull();
  expect(portalActivityNote("Nota manual\n" + heading + "Acción: Cliente subió un adjunto de QA")).toBeNull();
});

test("distinguishes the fiscal confirmation from the uploaded record and omits its text", () => {
  const details = "Datos fiscales recibidos desde Portal Cliente\nProyecto: Ejemplo";
  expect(dealPortalStatus({ datos_fiscales_recibidos: "false", datos_fiscales: details })).toEqual({
    fiscalReceived: false, fiscalDetailsPresent: true, step: null, daysInStep: null,
  });
  expect(dealPortalStatus({ datos_fiscales: " " }).fiscalDetailsPresent).toBe(false);
  expect(dealPortalStatus({ datos_fiscales: null }).fiscalDetailsPresent).toBe(false);
});
