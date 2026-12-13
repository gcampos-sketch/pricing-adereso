import { load } from "cheerio";
import { COMMERCIAL_PIPELINE, gateway, getCached, getPropertyOptionLabels, type RawDeal } from "./hubspot.server";
import { MARCHA_BLANCA_STAGE } from "./commercial-outcomes";
import { readDealActivityChannel } from "./deal-activity-analysis.server";
import { readConnectedCallDispositions } from "./contactability.server";
import { readDealActivityLinks } from "./deal-activity-associations.server";
import { readPrimaryDealCompanies } from "./loss-company-size.server";
import type { LossHistoryVersion } from "./loss-prior-score";
import { STAGE_FULL_LABELS } from "./pulse.server";
import { calendarDate } from "./service-overview";
import { PROJECT_NEXT_PARTIES } from "./project-delivery";
import {
  DEAL_CONTACT_PROPERTIES, PRE_KICKOFF_STAGE, WARNING_CONVERSATION, WARNING_STAGE, currentWarningConversation, dealContactSummary,
  warningActivity, warningNoteTouch, warningTimeline,
} from "./warning-deals";
import {
  DEAL_PORTAL_PROPERTIES, dealPortalStatus, portalActivityNote, fiscalStatus, isCredentialsEmail, onboardingBillingStatus, onboardingFastTrack, onboardingNoteType, onboardKind, rolloutMilestones, shouldActOnGhosting, stageFor,
  type DealPortalNotes, type OnboardingDeal, type OnboardingMode, type OnboardingSignal,
} from "./onboarding-deals";

type DealWithHistory = RawDeal & { propertiesWithHistory?: { dealstage?: LossHistoryVersion[] } };
type Batch<T> = { results?: T[]; status?: string; errors?: unknown[]; numErrors?: number };
const entry = (stage: string) => `hs_v2_date_entered_${stage}`;
const optionFields = [
  "pm", "csm", "productos_a_contratar", "motivo_deal_warning", "status_cobranza_otf_setup", "status_cobranzofacturacion",
  "estado_setup_en_control_financiero", "alerta_finanazas_negocio", "dealtype",
] as const;
const activityFields = {
  emails: ["hs_email_subject", "hs_email_status", "hs_email_direction"],
  notes: ["hs_note_body"],
};
const valuesOf = (raw?: string | null) => [...new Set((raw ?? "").split(";").map(value => value.trim()).filter(Boolean))];
const moneyOf = (raw?: string | null) => raw?.trim() && Number.isFinite(Number(raw)) ? Number(raw) : null;

async function batch<T extends RawDeal>(type: string, ids: string[], properties: readonly string[], history?: string[]) {
  const result = await gateway<Batch<T>>(`/crm/v3/objects/${type}/batch/read`, {
    method: "POST",
    body: JSON.stringify({ inputs: ids.map(id => ({ id })), properties, ...(history ? { propertiesWithHistory: history } : {}) }),
  });
  if (result.status && result.status !== "COMPLETE") throw new Error("Lectura incompleta de HubSpot");
  const allowed = new Set(ids);
  const rows = new Map<string, T>();
  for (const row of result.results ?? []) {
    if (!allowed.has(row.id) || rows.has(row.id) || !row.properties) throw new Error("Registro inesperado de HubSpot");
    rows.set(row.id, row);
  }
  return rows;
}

async function readActivities(ids: string[], type: keyof typeof activityFields) {
  const links = await readDealActivityLinks(ids, type);
  const uniqueIds = [...new Set([...links.values()].flat())];
  const records = new Map<string, RawDeal>();
  for (let offset = 0; offset < uniqueIds.length; offset += 100) {
    const rows = await batch(type, uniqueIds.slice(offset, offset + 100), ["hs_timestamp", ...activityFields[type]])
      .catch(() => new Map<string, RawDeal>());
    for (const [id, row] of rows) records.set(id, row);
  }
  return { links, records };
}

const companyOptions = (field: "csm" | "salud") => getCached(`onboarding:${field}-options`, 600_000, async () => {
  const result = await gateway<{ options?: { value: string; label: string }[] }>(`/crm/v3/properties/companies/${field}`);
  return new Map(result.options?.map(({ value, label }) => [value, label]));
}).catch(() => new Map<string, string>());

async function readCompanies(ids: string[], includeHealth: boolean) {
  const links = await readPrimaryDealCompanies(ids);
  const companyIds = [...new Set(links.values())];
  const [companies, csm, health] = await Promise.all([
    companyIds.length ? batch("companies", companyIds, includeHealth ? ["csm", "salud"] : ["csm"]) : new Map<string, RawDeal>(),
    companyOptions("csm"),
    includeHealth ? companyOptions("salud") : new Map<string, string>(),
  ]);
  return { links, companies, csm, health };
}

export async function readProjectCompanyCsms(ids: string[]) {
  const byDeal = new Map<string, string>();
  for (let offset = 0; offset < ids.length; offset += 50) {
    const { links, companies, csm } = await readCompanies(ids.slice(offset, offset + 50), false);
    for (const [dealId, companyId] of links) {
      const value = companies.get(companyId)?.properties['csm']?.trim();
      if (value) byDeal.set(dealId, csm.get(value) ?? value);
    }
  }
  return byDeal;
}

const noteWithLines = (html: string) => load(html.replace(/<(?:br\b[^>]*|\/p|\/div|\/li|\/h[1-6])>/gi, "\n"), {}, false).text();
const plainNote = (html: string) => noteWithLines(html).replace(/\s+/g, " ").trim();

async function readDealContactChannels(deals: readonly { id: string }[]) {
  const names = new Map<string, string>();
  const [emails, communications, calls, meetings] = await Promise.all([
    readDealActivityChannel("emails", deals, names),
    readDealActivityChannel("communications", deals, names),
    readConnectedCallDispositions().catch(() => null).then(async connected => {
      const data = await readDealActivityChannel("calls", deals, names, connected ?? undefined);
      if (!connected) for (const deal of deals) {
        if (data.events[deal.id]?.length) data.unavailable.push(deal.id);
      }
      return data;
    }),
    readDealActivityChannel("meetings", deals, names),
  ]);
  return { emails, communications, calls, meetings };
}

function contactNotes(id: string, data: Awaited<ReturnType<typeof readActivities>> | null) {
  const links = data?.links.get(id);
  if (!data || !links) return { notes: [], notesComplete: false };
  return {
    notesComplete: links.every(note => data.records.has(note)),
    notes: links.flatMap(note => {
      const p = data.records.get(note)?.properties;
      const touch = p && warningNoteTouch(plainNote(p["hs_note_body"] ?? ""), p["hs_timestamp"] ?? null);
      return touch ? [touch] : [];
    }),
  };
}

function portalNotesFor(id: string, data: Awaited<ReturnType<typeof readActivities>> | null, now: number): DealPortalNotes {
  const links = data?.links.get(id);
  if (!data || !links) return { latest: null, complete: false };
  let latest: DealPortalNotes["latest"] = null;
  let complete = true;
  for (const noteId of links) {
    const p = data.records.get(noteId)?.properties;
    if (!p) { complete = false; continue; }
    const label = portalActivityNote(noteWithLines(p["hs_note_body"] ?? ""));
    if (!label) continue;
    const timestamp = Date.parse(p["hs_timestamp"] ?? "");
    if (!Number.isFinite(timestamp) || timestamp > now) { complete = false; continue; }
    const at = new Date(timestamp).toISOString();
    if (!latest || at > latest.at) latest = { label, at };
  }
  return { latest, complete };
}

export async function readDealContactSummaries(deals: readonly RawDeal[]) {
  if (!deals.length) return {};
  const [channels, notes] = await Promise.all([
    readDealContactChannels(deals),
    readActivities(deals.map(deal => deal.id), "notes").catch(() => null),
  ]);
  const now = Date.now();
  return Object.fromEntries(deals.map(({ id, properties }) =>
    [id, {
      contact: dealContactSummary(warningActivity(id, properties, channels, now, contactNotes(id, notes))),
      portalNotes: portalNotesFor(id, notes, now),
    }] as const));
}

function evidenceFor(
  id: string,
  type: keyof typeof activityFields,
  data: Awaited<ReturnType<typeof readActivities>> | null,
  from: string | null,
  now: number,
) {
  const links = data?.links.get(id);
  let complete = links !== undefined && !!from;
  const signals: Partial<Record<"credentials" | "reminder" | "uploaded", OnboardingSignal>> = {};
  const min = from ? Date.parse(from) : 0;
  for (const activityId of links ?? []) {
    const p = data?.records.get(activityId)?.properties;
    if (!p) { complete = false; continue; }
    const at = Date.parse(p["hs_timestamp"] ?? "");
    const kind = type === "emails"
      ? isCredentialsEmail(p["hs_email_subject"] ?? "", p["hs_email_direction"] ?? null, p["hs_email_status"] ?? null) ? "credentials" : null
      : onboardingNoteType(plainNote(p["hs_note_body"] ?? ""));
    if (!kind) continue;
    if (!Number.isFinite(at) || at > now) { complete = false; continue; }
    if (!from || at < min || at <= Date.parse(signals[kind]?.at ?? "")) continue;
    signals[kind] = {
      at: new Date(at).toISOString(),
      source: type === "emails" ? "Correo" : kind === "uploaded" ? "Portal Cliente" : "Registro CRM SP",
    };
  }
  return { complete, ...signals };
}

export async function readOnboardingDeals(ids: string[], mode: OnboardingMode): Promise<Record<string, OnboardingDeal | null>> {
  const dealStage = stageFor(mode);
  const rollout = mode === "rollout";
  const developmentStage = "1086544542";
  const pilotStage = "213244763";
  const warningMode = mode === "warning";
  const records = await batch<DealWithHistory>("deals", ids, [
    "pipeline", "dealstage", "hubspot_owner_id", "closedate", "deal_currency_code", "hs_mrr", "otf",
    ...(warningMode ? DEAL_PORTAL_PROPERTIES : ["datos_fiscales_recibidos", "adobo_etapa_actual_portal_cliente"]),
    "crerdenciales_portal_clientes",
    "folio_factura_setup", "folio_primera_factura", "motivo_de_retraso", "alerta_sspp", "fecha_kickoff",
    entry(PRE_KICKOFF_STAGE), entry(WARNING_STAGE), ...optionFields,
    ...(rollout ? ["inicio_del_servicio", entry(MARCHA_BLANCA_STAGE), entry(developmentStage), entry(pilotStage)] : []),
    ...(warningMode ? [
      ...DEAL_CONTACT_PROPERTIES, WARNING_CONVERSATION,
      "sspp_motivo_del_riesgo_o_bloqueo", "sspp_pendientes_de_adereso", "sspp_pendientes_del_cliente",
      "sspp_avance_verificado_y_proximo_hito", "sspp_de_quien_depende_el_proximo_avance",
    ] : []),
  ], warningMode ? ["dealstage"] : undefined);
  const rows: Record<string, OnboardingDeal | null> = {};
  const cohort = [...records.values()].filter(({ id, properties }) => {
    if (properties["pipeline"] === COMMERCIAL_PIPELINE && properties["dealstage"] === dealStage) return true;
    rows[id] = null;
    return false;
  });
  if (!cohort.length) return rows;
  const scope = cohort.map(deal => deal.id);
  const [options, companies, emails, notes, warningChannels] = await Promise.all([
    Promise.all(optionFields.map(async field => [field, await getPropertyOptionLabels(field).catch(() => new Map<string, string>())] as const)).then(pairs => new Map(pairs)),
    readCompanies(scope, rollout).catch(() => null),
    rollout ? null : readActivities(scope, "emails").catch(() => null),
    rollout ? null : readActivities(scope, "notes").catch(() => null),
    warningMode ? readDealContactChannels(cohort) : null,
  ]);
  const now = Date.now();
  const stageDate = (raw?: string | null) => {
    const at = Date.parse(raw ?? "");
    return Number.isFinite(at) && at <= now ? new Date(at).toISOString() : null;
  };
  for (const { id, properties: p, propertiesWithHistory } of cohort) {
    const option = (field: typeof optionFields[number], value: string) => options.get(field)?.get(value) || value;
    const value = (field: typeof optionFields[number]) => p[field]?.trim() ? option(field, p[field]!.trim()) : null;
    const list = (field: typeof optionFields[number]) => valuesOf(p[field]).map(value => option(field, value));
    const enteredE6 = stageDate(p[entry(PRE_KICKOFF_STAGE)]);
    const warning = mode === "warning" ? warningTimeline(p, propertiesWithHistory?.dealstage ?? [], now) : null;
    const enteredRollout = rollout ? stageDate(p[entry(MARCHA_BLANCA_STAGE)]) : null;
    const currentEntry = rollout ? enteredRollout : enteredE6;
    const age = warning ? warning.days : currentEntry ? Math.floor((now - Date.parse(currentEntry)) / 86_400_000) : null;
    const evidenceFrom = enteredE6 ?? warning?.enteredAt ?? null;
    const sent = evidenceFor(id, "emails", emails, evidenceFrom, now);
    const log = evidenceFor(id, "notes", notes, evidenceFrom, now);
    const credentials = [sent.credentials, log.credentials].sort((a, b) => (b?.at ?? "").localeCompare(a?.at ?? ""))[0] ?? null;
    const companyId = companies?.links.get(id);
    const company = companyId && companies?.companies.get(companyId);
    const csm = company ? company.properties["csm"]?.trim() : null;
    const health = company ? company.properties["salud"]?.trim() : null;
    const text = (key: string) => p[key]?.trim() || null;
    rows[id] = {
      ...(warningMode ? { portal: dealPortalStatus(p), portalNotes: portalNotesFor(id, notes, now), warningUnblock: {
        blocker: text("sspp_motivo_del_riesgo_o_bloqueo"),
        aderesoPending: text("sspp_pendientes_de_adereso"),
        customerPending: text("sspp_pendientes_del_cliente"),
        nextParty: PROJECT_NEXT_PARTIES.get(text("sspp_de_quien_depende_el_proximo_avance") ?? "") ?? null,
        milestone: text("sspp_avance_verificado_y_proximo_hito"),
        commercialNextStep: text("hs_next_step"),
      } } : {}),
      ...(warningChannels ? {
        warningContact: warningActivity(id, p, warningChannels, now, {
          ...contactNotes(id, notes), enteredAt: warning?.enteredAt ?? null,
        }),
        warningConversation: currentWarningConversation(p[WARNING_CONVERSATION], warning?.enteredAt ?? null, now),
      } : {}),
      ...(rollout ? { rollout: {
        enteredAt: enteredRollout,
        expectedStart: calendarDate(p["inicio_del_servicio"]) || null,
        companyHealth: health ? companies?.health.get(health) ?? null : null,
        milestones: rolloutMilestones(enteredRollout, [
          { label: "Ganado", at: enteredE6 },
          { label: "Desarrollo", at: stageDate(p[entry(developmentStage)]) },
          { label: "Piloto", at: stageDate(p[entry(pilotStage)]) },
        ]),
      } } : {}),
      enteredE6, enteredWarning: warning?.enteredAt ?? null,
      previousStage: warning?.previousStageId ? STAGE_FULL_LABELS[warning.previousStageId] ?? null : null,
      closeDate: calendarDate(p["closedate"] ?? "") || null, age, kind: onboardKind(p["dealtype"]) ?? value("dealtype"),
      products: list("productos_a_contratar"), ownerId: p["hubspot_owner_id"] ?? "",
      pm: value("pm"), csm: csm ? companies?.csm.get(csm) ?? csm : value("csm"),
      companyChecked: rollout ? !!company : !!companies && (!companyId || !!company), currency: p["deal_currency_code"] || null,
      mrr: moneyOf(p["hs_mrr"]), setup: moneyOf(p["otf"]),
      fiscal: fiscalStatus(p["dealtype"], p["datos_fiscales_recibidos"]),
      portalStep: p["adobo_etapa_actual_portal_cliente"]?.trim() || null,
      credentials, credentialsFlag: p["crerdenciales_portal_clientes"] === "true",
      reminder: log.reminder ?? null, uploaded: log.uploaded ?? null,
      checkedEmails: sent.complete, checkedNotes: log.complete,
      mrrBillingStatus: onboardingBillingStatus(value("status_cobranzofacturacion"), p["folio_primera_factura"]),
      setupBillingStatus: onboardingBillingStatus(value("status_cobranza_otf_setup"), p["folio_factura_setup"]),
      finance: value("estado_setup_en_control_financiero"), financeAlerts: list("alerta_finanazas_negocio"),
      warningReasons: list("motivo_deal_warning"), warningDelay: p["motivo_de_retraso"]?.trim() || null,
      ssppAlert: p["alerta_sspp"]?.trim() || null,
      kickoffDate: calendarDate(p["fecha_kickoff"]) || null,
      fastTrack: rollout ? null : onboardingFastTrack(valuesOf(p["productos_a_contratar"]), p["dealtype"], warning ? warning.enteredAt : enteredE6, now),
      actionable: mode === "warning" && shouldActOnGhosting(valuesOf(p["motivo_deal_warning"]), age),
    };
  }
  return rows;
}
