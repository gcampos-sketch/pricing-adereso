import { activityChannels, DAY_MS, type ActivityChannel, type ActivityReport } from "./deal-activity-analysis";
import type { LossHistoryVersion } from "./loss-prior-score";

export const WARNING_STAGE = "1278792585";
export const WARNING_CONVERSATION = "ultima_conversacion_en_warning";
const DAY = DAY_MS;
const localDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Coyhaique" });
export const PRE_KICKOFF_STAGE = "174677684";
const WARNING_ENTRY = `hs_v2_date_entered_${WARNING_STAGE}`;

export const WARNING_PROPERTIES = {
  motivo_deal_warning: "Motivo Warning",
  motivo_de_retraso: "Motivo de retraso",
  alerta_finanazas_negocio: "Alerta Finanzas",
  alerta_sspp: "Alerta SSPP",
} as const;

export type WarningProperty = keyof typeof WARNING_PROPERTIES;
export type WarningDetail = {
  enteredAt: string | null;
  previousStage: string | null;
  previousDays: number | null;
  days: number | null;
  fields: Partial<Record<WarningProperty, string[]>>;
  kickoffPending?: boolean;
  activity?: WarningActivity;
};

const timestamp = (value?: string | null) => value && /^\d{4}-\d{2}-\d{2}T/.test(value) ? Date.parse(value) : NaN;

export function warningTimeline(
  properties: Record<string, string | null>,
  history: LossHistoryVersion[],
  now: number,
): Omit<WarningDetail, "fields" | "activity" | "kickoffPending"> & { previousStageId: string | null } {
  const entry = timestamp(properties[WARNING_ENTRY]);
  const hasEntry = Number.isFinite(entry) && entry <= now;
  const result = {
    enteredAt: hasEntry ? new Date(entry).toISOString() : null,
    days: hasEntry ? Math.floor((now - entry) / DAY) : null,
    previousStage: null,
    previousStageId: null,
    previousDays: null,
  };
  const byTime = new Map<number, Set<string>>();
  for (const version of history) {
    const at = timestamp(version.timestamp);
    if (!Number.isFinite(at) || at > now) return result;
    const values = byTime.get(at) ?? new Set<string>();
    values.add(version.value?.trim() ?? "");
    byTime.set(at, values);
  }
  const stages = [...byTime].sort(([a], [b]) => b - a);
  const stageAt = (index: number) => {
    const values = stages[index]?.[1];
    return values?.size === 1 ? [...values][0] || null : null;
  };
  if (stageAt(0) !== WARNING_STAGE) return result;
  let previous = 1;
  while (stageAt(previous) === WARNING_STAGE) previous++;

  const warningAt = stages[previous - 1]![0];
  if (hasEntry && warningAt !== entry) return result;
  const previousStageId = stageAt(previous);
  // Entered dates give the current stay; exact history supplies the adjacent stage and its own stay.
  const current = { enteredAt: new Date(warningAt).toISOString(), days: Math.floor((now - warningAt) / DAY) };
  if (!previousStageId) return { ...result, ...current };
  let start = previous;
  while (stageAt(start + 1) === previousStageId) start++;
  const precedingStage = stageAt(start + 1);
  return {
    ...result,
    ...current,
    previousStageId,
    previousDays: precedingStage ? Math.floor((warningAt - stages[start]![0]) / DAY) : null,
  };
}

export const WARNING_CONTACT = {
  continuous: "Contacto sostenido",
  recent: "Contacto reciente",
  attempts: "Gestión reciente · sin respuesta registrada",
  logged: "Contacto en CRM · sin interacción verificada",
  stale: "Sin contacto hace 14 días o más",
  none: "Sin contacto ni gestión reciente registrados",
  unknown: "Cobertura insuficiente",
} as const;

export type WarningContact = keyof typeof WARNING_CONTACT;
export type WarningTouch = { at: string; source: string };
export type WarningNoteTouch = WarningTouch & { kind: "exchange" | "outreach" };
export const DEAL_CONTACT_PROPERTIES = ["notes_last_contacted", "notes_last_updated", "notes_next_activity_date", "hs_next_step"] as const;

export type DealContactSummary = Pick<WarningActivity, "lastContact" | "lastActivity" | "lastExchange" | "lastOutreach" | "nextActivity" | "complete">;

export type WarningActivity = {
  lastContact: string | null;
  lastExchange: WarningTouch | null;
  lastOutreach: WarningTouch | null;
  contactDays: number;
  lastActivity: string | null;
  lastMeeting: string | null;
  lastReply: string | null;
  lastConnectedCall: string | null;
  nextActivity: string | null;
  nextStep: string | null;
  recentCounts: Record<ActivityChannel, number>;
  complete: boolean;
  contact: WarningContact;
};

export function warningActivity(id: string, properties: Record<string, string | null>,
  channels: ActivityReport["channels"], now: number,
  options?: { enteredAt?: string | null; notes: WarningNoteTouch[]; notesComplete: boolean },
): WarningActivity {
  const nativeDate = (name: string, future = false) => {
    const at = timestamp(properties[name]);
    return Number.isFinite(at) && (future ? at >= now : at <= now) ? at : null;
  };
  const format = (at: number | null) => at === null ? null : new Date(at).toISOString();
  const entered = timestamp(options?.enteredAt);
  const cutoff = now - 14 * DAY;
  const hasStageCut = options?.enteredAt !== undefined;
  const inWindow = (at: number) => at > cutoff && (!hasStageCut || (Number.isFinite(entered) && at >= entered));
  const lastContact = nativeDate("notes_last_contacted");
  const lastActivity = nativeDate("notes_last_updated");
  const contactDays = new Set<string>();
  let latestReply: number | null = null;
  let latestMeeting: number | null = null;
  let latestConnectedCall: number | null = null;
  let recentOutreach = false;
  let complete = (options?.notesComplete ?? true) && (!hasStageCut || Number.isFinite(entered));
  let lastExchange: WarningTouch | null = null;
  let lastOutreach: WarningTouch | null = null;
  function record(at: number, source: string, kind: WarningNoteTouch["kind"]) {
    const touch = { at: new Date(at).toISOString(), source };
    if (kind === "exchange") {
      if (touch.at > (lastExchange?.at ?? "")) lastExchange = touch;
      if (inWindow(at)) contactDays.add(localDate.format(at));
    } else {
      if (touch.at > (lastOutreach?.at ?? "")) lastOutreach = touch;
      if (inWindow(at)) recentOutreach = true;
    }
  }
  const recentCounts = { emails: 0, communications: 0, calls: 0, meetings: 0 };
  for (const channel of activityChannels) {
    const data = channels[channel];
    if (data.unavailable.includes(id) || data.undated.includes(id)) complete = false;
    for (const event of data.events[id] ?? []) {
      if (!event.counted || event.at > now) continue;
      const reply = (channel === "emails" && event.status === "Entrante")
        || (channel === "communications" && event.status === "Recibido");
      const meeting = channel === "meetings" && event.status === "Realizada";
      const connected = channel === "calls" && /^Conectada(?: ·|$)/.test(event.status);
      if (connected) latestConnectedCall = Math.max(latestConnectedCall ?? 0, event.at);
      if (reply) latestReply = Math.max(latestReply ?? 0, event.at);
      if (meeting) latestMeeting = Math.max(latestMeeting ?? 0, event.at);
      if (inWindow(event.at)) recentCounts[channel]++;
      const source = channel === "emails" ? "Correo" : channel === "communications" ? "WhatsApp"
        : channel === "meetings" ? "Reunión" : "Llamada";
      if (reply || meeting || connected) record(event.at, source, "exchange");
      else if (event.status === "Enviado" || (channel === "calls" && event.status.endsWith("Saliente")))
        record(event.at, channel === "calls" ? "Intento de llamada" : source, "outreach");
    }
  }

  for (const note of options?.notes ?? []) {
    const at = timestamp(note.at);
    if (Number.isFinite(at) && at <= now) record(at, note.source, note.kind);
  }
  const lastInteraction = lastExchange !== null;
  const contact: WarningContact = contactDays.size >= 2 ? "continuous"
    : contactDays.size ? "recent"
    : !complete ? "unknown"
    : recentOutreach ? "attempts"
    : lastContact !== null && inWindow(lastContact) ? "logged"
    : lastInteraction || lastContact !== null ? "stale"
    : "none";
  return {
    lastContact: format(lastContact), lastActivity: format(lastActivity),
    lastExchange, lastOutreach, contactDays: contactDays.size,
    lastMeeting: format(latestMeeting), lastReply: format(latestReply), lastConnectedCall: format(latestConnectedCall),
    nextActivity: format(nativeDate("notes_next_activity_date", true)),
    nextStep: properties["hs_next_step"]?.trim() || null,
    recentCounts, complete, contact,
  };
}

export function dealContactSummary(activity: WarningActivity): DealContactSummary {
  const { lastContact, lastActivity, lastExchange, lastOutreach, nextActivity, complete } = activity;
  return { lastContact, lastActivity, lastExchange, lastOutreach, nextActivity, complete };
}

export function dealContactEntries(contact: DealContactSummary) {
  const exchange = contact.lastExchange;
  const outreach = contact.lastOutreach;
  const nativeContact = contact.lastContact;
  const latestShown = [exchange?.at ?? "", outreach?.at ?? "", nativeContact ?? ""].sort().at(-1);
  return [
    ...(exchange ? [{ label: "Último contacto confirmado", at: exchange.at, source: exchange.source }] : []),
    ...(nativeContact && (!exchange || nativeContact > exchange.at) ? [{
      label: "Contacto registrado en HubSpot", at: nativeContact, source: null,
    }] : []),
    ...(outreach ? [{ label: "Última gestión saliente", at: outreach.at, source: outreach.source }] : []),
    ...(contact.lastActivity && (!latestShown || contact.lastActivity > latestShown) ? [{
      label: "Última actividad en HubSpot", at: contact.lastActivity, source: null,
    }] : []),
    ...(contact.nextActivity ? [{ label: "Próxima actividad", at: contact.nextActivity, source: null }] : []),
  ];
}

const months = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function warningNoteTouch(text: string, loggedAt: string | null): WarningNoteTouch | null {
  const logged = timestamp(loggedAt);
  if (!Number.isFinite(logged)) return null;
  if (/^(?:✉️\s*)?Correo enviado desde CRM SP\s+Tipo:\s*.+?\s+Asunto:/i.test(text) &&
      /\bID del mensaje:\s*[\w-]+/i.test(text) && /\bPara:\s*[\w.+-]+@(?!adere\.so\b)[\w.-]+\.[a-z]{2,}/i.test(text)) {
    return { at: new Date(logged).toISOString(), source: "Correo automático", kind: "outreach" };
  }
  const meeting = /\bEsta nota fue cargada por diio\s+(?:Videollamada|Reunión)\s*·\s*(\d{1,2}) de ([a-z]+) de (\d{4})\s*·\s*↗?\s*Ver en diio\b/i.exec(text);
  if (!meeting) return null;
  const month = months.indexOf(meeting[2]!.toLowerCase()) + 1;
  if (!month) return null;
  const date = `${meeting[3]}-${String(month).padStart(2, "0")}-${meeting[1]!.padStart(2, "0")}`;
  const at = Date.parse(date + "T12:00:00Z");
  if (!Number.isFinite(at) || new Date(at).toISOString().slice(0, 10) !== date || date > localDate.format(logged)) return null;
  return { at: new Date(at).toISOString(), source: "Reunión según diio", kind: "exchange" };
}

export function currentWarningConversation(raw: string | null | undefined, enteredAt: string | null, now: number) {
  const value = raw?.trim();
  const entered = timestamp(enteredAt);
  if (!value || !Number.isFinite(entered)) return null;
  const parts = /^(\d{4}-\d{2}-\d{2})\s*·\s*([\s\S]+)$/.exec(value);
  if (!parts) return null;
  const date = parts[1]!;
  const at = Date.parse(date + "T12:00:00Z");
  return Number.isFinite(at) && new Date(at).toISOString().slice(0, 10) === date &&
    date >= localDate.format(entered) && date <= localDate.format(now)
    ? { date, text: parts[2]!.trim().slice(0, 1200) } : null;
}

export const WARNING_HEALTH = {
  critical: "Crítica",
  priority: "Prioritaria",
  watch: "En observación",
  unknown: "Sin evaluar",
} as const;

export const WARNING_PRIORITY_DAYS = 7;
export const WARNING_LONG_STAY_DAYS = 30;

export function warningHealth(detail?: WarningDetail): keyof typeof WARNING_HEALTH {
  if (!detail) return "unknown";
  const operationalAlert = detail.fields.alerta_finanazas_negocio?.some(value => value !== "Deal en warning")
    || detail.fields.alerta_sspp?.length;
  const contact = detail.activity?.contact;
  if (detail.days !== null && detail.days >= WARNING_LONG_STAY_DAYS && (contact === "stale" || contact === "attempts" || contact === "none")) {
    return "critical";
  }
  if (operationalAlert || (detail.days !== null && detail.days >= WARNING_PRIORITY_DAYS)) return "priority";
  return detail.days === null ? "unknown" : "watch";
}
