import { MARCHA_BLANCA_STAGE } from "./commercial-outcomes";
import { DAY_MS } from "./deal-activity-analysis";
import { PRE_KICKOFF_STAGE, WARNING_STAGE, WARNING_LONG_STAY_DAYS, WARNING_PRIORITY_DAYS, type WarningActivity } from "./warning-deals";

export type OnboardingMode = "kickoff" | "warning" | "rollout";
export type OnboardingSignal = { at: string; source: "Correo" | "Registro CRM SP" | "Portal Cliente" };
export type RolloutProgress = {
  enteredAt: string | null;
  expectedStart: string | null;
  companyHealth: string | null;
  milestones: { label: string; at: string }[];
};
export type DealCardBilling = {
  currency: string | null;
  mrr: number | null;
  setup: number | null;
  mrrBillingStatus: string | null;
  setupBillingStatus: string | null;
  financeAlerts: string[];
  finance?: string | null;
};

export const DEAL_PORTAL_PROPERTIES = [
  "datos_fiscales_recibidos", "datos_fiscales", "adobo_etapa_actual_portal_cliente", "adobo_dias_en_etapa_actual",
] as const;

export type DealPortalStatus = {
  fiscalReceived: boolean | null;
  fiscalDetailsPresent: boolean | null;
  step: string | null;
  daysInStep: number | null;
};
export type DealPortalActivity = { label: string; at: string };
export type DealPortalNotes = { latest: DealPortalActivity | null; complete: boolean };

export function dealPortalStatus(properties: Record<string, string | null | undefined>): DealPortalStatus {
  const fiscal = properties["datos_fiscales_recibidos"];
  const fiscalDetails = properties["datos_fiscales"];
  const dayValue = properties["adobo_dias_en_etapa_actual"]?.trim();
  const days = dayValue ? Number(dayValue) : NaN;
  return {
    fiscalReceived: fiscal === "true" ? true : fiscal === "false" ? false : null,
    fiscalDetailsPresent: fiscalDetails === undefined ? null : Boolean(fiscalDetails?.trim()),
    step: properties["adobo_etapa_actual_portal_cliente"]?.trim() || null,
    daysInStep: Number.isSafeInteger(days) && days >= 0 ? days : null,
  };
}

const portalActivities = new Map([
  ["Cliente subió un archivo de documentación", "Carga de documentación"],
  ["Cliente subió un archivo de flujo", "Carga de un flujo"],
  ["Cliente subió documentación de APIs", "Carga de documentación de APIs"],
  ["Cliente subió un adjunto de QA", "Carga de un adjunto de QA"],
  ["Cliente dejó un comentario de facturación", "Comentario de facturación"],
  ["Cliente dejó un comentario sobre APIs", "Comentario sobre APIs"],
  ["Cliente dejó notas al documentar una API", "Notas en la documentación de una API"],
]);

export function portalActivityNote(text: string) {
  const match = /^🌐\s*Actividad en Portal Cliente[ \t]*\r?\n[ \t]*Acción:[ \t]*([^\r\n]+)(?:\r?\n|$)/u.exec(text.trim());
  return match ? portalActivities.get(match[1]!.trim()) ?? null : null;
}

export type OnboardingDeal = DealCardBilling & {
  portal?: DealPortalStatus;
  portalNotes?: DealPortalNotes;
  rollout?: RolloutProgress;
  enteredE6: string | null;
  enteredWarning: string | null;
  warningContact?: WarningActivity;
  warningConversation?: { date: string; text: string } | null;
  previousStage: string | null;
  closeDate: string | null;
  age: number | null;
  kind: string | null;
  products: string[];
  ownerId: string;
  pm: string | null;
  csm: string | null;
  companyChecked: boolean;
  fiscal: "received" | "pending" | "optional" | "unknown";
  portalStep: string | null;
  credentials: OnboardingSignal | null;
  credentialsFlag: boolean;
  reminder: OnboardingSignal | null;
  uploaded: OnboardingSignal | null;
  checkedEmails: boolean;
  checkedNotes: boolean;
  warningReasons: string[];
  warningDelay: string | null;
  warningUnblock?: WarningUnblock;
  ssppAlert: string | null;
  kickoffDate: string | null;
  fastTrack: OnboardingFastTrack | null;
  actionable: boolean;
};

const stagesByMode: Record<OnboardingMode, string> = {
  kickoff: PRE_KICKOFF_STAGE,
  warning: WARNING_STAGE,
  rollout: MARCHA_BLANCA_STAGE,
};
export const stageFor = (mode: OnboardingMode) => stagesByMode[mode];

const RECENT_WON_MAX_DAYS = 2;
export const onboardingAgeLimits = {
  kickoff: { reviewFrom: RECENT_WON_MAX_DAYS + 1, priorityFrom: 7 },
  warning: { reviewFrom: WARNING_PRIORITY_DAYS, priorityFrom: WARNING_LONG_STAY_DAYS },
} as const;

export function onboardingAgeStatus(mode: keyof typeof onboardingAgeLimits, days: number | null) {
  if (days === null || !Number.isInteger(days) || days < 0) return "unknown";
  const { reviewFrom, priorityFrom } = onboardingAgeLimits[mode];
  if (days >= priorityFrom) return "priority";
  return days >= reviewFrom ? "review" : "recent";
}

export function expectedStartStatus(date: string | null, today: string) {
  if (!date) return "missing";
  if (date < today) return "overdue";
  return date === today ? "today" : "scheduled";
}

export function rolloutMilestones(enteredAt: string | null, entries: { label: string; at: string | null }[]) {
  if (!enteredAt) return [];
  return entries.filter((entry): entry is { label: string; at: string } =>
    entry.at !== null && entry.at <= enteredAt,
  ).sort((first, second) => first.at.localeCompare(second.at));
}
export const ghostingReasons = new Set(["Ghosting en desarrollo", "Ghosting en QA", "Ghosting en salida a prod"]);

const deskLicense = "Desk (Licencia adicional)";
const conversationPacks = new Set(["Desk", "Studio Agent"]);
const upsell = "Upsell (mas de los mismo)";
export type OnboardingFastTrack = {
  kind: "desk-licenses" | "conversation-packs";
  overOneDay: boolean | null;
};
export const fastTrackLabels: Record<OnboardingFastTrack["kind"], string> = {
  "desk-licenses": "Upsell de licencias Desk",
  "conversation-packs": "Solo bolsas de conversaciones Desk o Studio Agent",
};

/** Uses exact native values and the current stage entry. This does not determine service readiness. */
export function onboardingFastTrack(
  products: readonly string[], dealtype: string | null | undefined, stageEnteredAt: string | null, now: number,
): OnboardingFastTrack | null {
  if (!products.length) return null;
  const at = Date.parse(stageEnteredAt ?? "");
  const overOneDay = Number.isFinite(at) && at <= now ? now - at > DAY_MS : null;
  if (dealtype === upsell && products.every(product => product === deskLicense)) {
    return { kind: "desk-licenses", overOneDay };
  }
  if (products.every(product => conversationPacks.has(product))) {
    return { kind: "conversation-packs", overOneDay };
  }
  return null;
}

const kickoffPending = "Kick off pendiente";
const ghosting = "Ghosting";
const otherReason = "Otro";
const otherReasons = "Otros motivos";
export const missingWarningReason = "Sin motivo registrado";

function ssppReasonGroup(alert: string) {
  const value = alert.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
  if (/^ghosting(?:\s|[:.,-]|$)/.test(value)) return ghosting;
  if (/^kick[\s-]*off(?:\s|[:–-])+(?:pendiente|por (?:agendar|coordinar|realizar)|no (?:realizado|agendado))\b/.test(value)
    || /^(?:aun )?(?:sin|falta(?: realizar)?|pendiente(?: de)?|no ha llegado a(?:l)?) (?:el )?kick[\s-]*off\b/.test(value)) {
    return kickoffPending;
  }
  return otherReasons;
}

export function onboardingWarningContext(info: Pick<OnboardingDeal, "warningReasons" | "ssppAlert">) {
  const reasons = info.warningReasons.filter(reason => reason !== otherReason);
  const hasOther = info.warningReasons.includes(otherReason);
  const sspp = (hasOther || !reasons.length) ? info.ssppAlert?.trim() || null : null;
  const groups = new Set(reasons.map(reason => ghostingReasons.has(reason) ? ghosting : reason));
  if (sspp) groups.add(ssppReasonGroup(sspp));
  else if (hasOther) groups.add(otherReasons);
  if (!groups.size) groups.add(missingWarningReason);
  return { reasons, sspp, hasOther, groups: [...groups] };
}

export function onboardingWarningAlerts(info: Pick<OnboardingDeal, "warningReasons" | "ssppAlert" | "financeAlerts">) {
  const sspp = info.ssppAlert?.trim() || null;
  const kickoff = (sspp !== null && ssppReasonGroup(sspp) === kickoffPending)
    || info.warningReasons.some(reason => ssppReasonGroup(reason) === kickoffPending);
  const finance = info.financeAlerts.filter(alert => alert !== "Deal en warning");
  return { kickoff, sspp, finance };
}

export type WarningUnblock = {
  blocker: string | null;
  aderesoPending: string | null;
  customerPending: string | null;
  nextParty: string | null;
  milestone: string | null;
  commercialNextStep: string | null;
};

const warningGuidance = new Map([
  [kickoffPending, "Confirmar con el cliente si falta agendar el kick off o realizarlo."],
  ["Pago setup pendiente", "Confirmar con Finanzas la condición de pago del setup para poder avanzar."],
  ["Salida de scope inicial", "Acordar con el cliente qué queda dentro del alcance y qué requiere aprobación adicional."],
  ["Ghosting en desarrollo", "Retomar contacto y confirmar la dependencia o validación pendiente para seguir el desarrollo."],
  ["Ghosting en QA", "Retomar contacto y confirmar quién validará las pruebas de QA y cuándo."],
  ["Ghosting en salida a prod", "Retomar contacto y confirmar la autorización y la ventana de salida a producción."],
]);

export function warningUnblockDetails(info: Pick<OnboardingDeal, "warningUnblock" | "warningReasons" | "ssppAlert">) {
  const details = info.warningUnblock;
  const evidence = [
    { label: "Pendiente de Adereso", value: details?.aderesoPending },
    { label: "Pendiente del cliente", value: details?.customerPending },
    { label: "Condición para avanzar · SSPP", value: details?.blocker },
    { label: "Próximo hito · SSPP", value: details?.milestone },
    { label: "Próximo paso · HubSpot", value: details?.commercialNextStep },
  ];
  const unique = new Set<string>();
  const recorded = evidence.flatMap(({ label, value }) => {
    if (!value || unique.has(value)) return [];
    unique.add(value);
    return [{ label, value }];
  });
  const reasons = new Set(info.warningReasons);
  if (info.ssppAlert && ssppReasonGroup(info.ssppAlert) === kickoffPending) reasons.add(kickoffPending);
  const suggested = recorded.length ? [] : Array.from(reasons).flatMap(reason => warningGuidance.get(reason) ?? []);
  return { recorded, suggested, nextParty: details?.nextParty ?? null };
}

export function shouldActOnGhosting(rawReasons: string[], days: number | null) {
  return days !== null && days > 20 && rawReasons.some(reason => ghostingReasons.has(reason));
}

export function onboardKind(type: string | null | undefined) {
  if (type === "newbusiness") return "Cliente nuevo";
  if (type === upsell) return "Upsell";
  if (type === "Cross sell (producto nuevo)") return "Cross sell";
  return null;
}

export function fiscalStatus(type: string | null | undefined, value: string | null | undefined): OnboardingDeal["fiscal"] {
  if (value === "true") return "received";
  if (type === upsell) return "optional";
  return value === "false" ? "pending" : "unknown";
}

export function onboardingBillingStatus(status: string | null, folio: string | null | undefined) {
  return status?.trim() || (folio?.trim() ? "Folio registrado" : null);
}

const compactBillingLabels = new Map([
  ["0. No Comenzado (MRR)", "No comenzado"],
  ["Facturado MRR anticipado", "Facturado anticipado"],
  ["Pagado MRR anticipado", "Pagado anticipado"],
  ["1. Nota Venta enviada (MRR)", "Nota de venta enviada"],
  ["2. Factura enviada (MRR)", "Factura enviada"],
  ["4. Factura enviada (MRR)", "Factura enviada"],
  ["3. Pago recibido", "Pago recibido"],
  ["5. Pago recibido", "Pago recibido"],
  ["2.1 Factura parcial enviada (MRR)", "Factura parcial enviada"],
  ["3.1 Pago parcial recibido", "Pago parcial recibido"],
  ["Nota de venta enviada (Setup parcial)", "Nota de venta parcial"],
  ["Factura enviada (Setup parcial)", "Factura parcial enviada"],
  ["Pago recibido (Setup parcial)", "Pago parcial recibido"],
  ["Nota de venta enviada (Setup completo)", "Nota de venta enviada"],
  ["Factura enviada (Setup completo)", "Factura enviada"],
  ["Pago recibido (Setup completo)", "Pago recibido"],
  ["Factura enviada (otros OTF)", "Factura enviada · otros OTF"],
  ["Factura pagada (Otros OTF)", "Factura pagada · otros OTF"],
]);

export function compactOnboardingBillingLabel(status: string) {
  return compactBillingLabels.get(status) ?? status;
}

export const fiscalLabels = {
  received: "Recibidos",
  pending: "Pendientes",
  optional: "No requeridos",
  unknown: "Sin confirmar",
};

export function onboardingStage(row: OnboardingDeal) {
  if (row.portalStep === "Completado") return "Portal completado";
  if (row.portalStep && !/^(inicio|documentaci[oó]n(?: onboarding)?)$/i.test(row.portalStep)) return row.portalStep;
  if (row.uploaded) return "Documentos cargados";
  if (row.portalStep && /^documentaci[oó]n/i.test(row.portalStep)) return row.portalStep;
  if (row.fiscal === "received") return "Datos fiscales recibidos";
  if (row.credentials) return "Credenciales enviadas";
  if (row.credentialsFlag) return "Credenciales registradas";
  if (row.reminder) return "Recordatorio enviado";
  if (row.age !== null && row.age <= RECENT_WON_MAX_DAYS && !row.enteredWarning && row.checkedEmails && row.checkedNotes) return "Recién ganado";
  return row.portalStep ?? "Avance sin confirmar";
}

/** Recognizes exact automated activity types. The note is never included in the client response. */
export function onboardingNoteType(text: string) {
  if (/^(?:✉️\s*)?Correo enviado desde CRM SP\s+Tipo:\s*Credenciales del portal cliente\s+Asunto:/i.test(text)
    && /\bID del mensaje:\s*[\w-]+/i.test(text)) return "credentials";
  if (/^(?:✉️\s*)?Correo enviado desde CRM SP\s+Tipo:\s*Recordatorio onboarding documentation d[ií]a h[aá]bil \d+\s+Asunto:/i.test(text)
    && /\bID del mensaje:\s*[\w-]+/i.test(text)) return "reminder";
  if (/^(?:🌐\s*)?Actividad en Portal Cliente\s+Acci[oó]n:\s*Cliente subi[oó] (?:un archivo de documentaci[oó]n|documentaci[oó]n de APIs)\s+Proyecto:/i.test(text)) return "uploaded";
  return null;
}

export function isCredentialsEmail(subject: string, direction: string | null, status: string | null) {
  return direction === "EMAIL" && status === "SENT"
    && /^(?:tus )?credenciales (?:para |de(?:l)? )?(?:el )?portal(?: (?:cliente|adereso))?(?:\s*[·|–—-].*)?[!.]?$/i.test(subject.trim());
}
