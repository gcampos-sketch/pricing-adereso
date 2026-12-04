import { describe, expect, test } from "bun:test";
import { expectedStartStatus, fiscalStatus, rolloutMilestones, stageFor, isCredentialsEmail, onboardKind, onboardingAgeStatus, onboardingNoteType, onboardingStage, shouldActOnGhosting, type OnboardingDeal } from "../src/lib/onboarding-deals";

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
