import { describe, expect, test } from "bun:test";
import { fiscalStatus, isCredentialsEmail, onboardKind, onboardingNoteType, onboardingStage, shouldActOnGhosting, type OnboardingDeal } from "../src/lib/onboarding-deals";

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
