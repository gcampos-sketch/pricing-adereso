import { isCompletedOwnerMeeting, summarizeOwnerChannel, type DealOwnerActivity } from "./deal-owner-activity";
import { load } from "cheerio";
import { COMMERCIAL_PIPELINE, gateway, type RawDeal } from "./hubspot.server";
import { SDR_PIPELINE } from "./pipeline-analysis";
import { isRecordedWhatsApp } from "./whatsapp-count";

/** IDs de objetos asociados por deal, vía batch read de asociaciones v4. */
export async function readDealActivityLinks(
  dealIds: string[], type: "emails" | "calls" | "communications" | "meetings" | "notes",
): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  for (let i = 0; i < dealIds.length; i += 100) {
    const chunk = dealIds.slice(i, i + 100);
    const res = await gateway<{
      results: { from: { id: string }; to: { toObjectId: string | number }[]; paging?: {next?: {after?: string}} }[];
      errors?: { subCategory?: string; context?: { fromObjectId?: string[] } }[];
      numErrors?: number;
      status?: string;
    }>(`/crm/v4/associations/deals/${type}/batch/read`, {
      method: "POST",
      body: JSON.stringify({ inputs: chunk.map((id) => ({ id })) }),
    });
    if (res.status && res.status !== "COMPLETE") throw new Error("Lectura incompleta de asociaciones");
    const found = new Set<string>();
    for (const row of res.results ?? []) {
      if (!chunk.includes(row.from.id) || found.has(row.from.id) || !Array.isArray(row.to))
        throw new Error("Asociación inesperada");
      found.add(row.from.id);
    }
    const empty = new Set<string>();
    for (const error of res.errors ?? []) {
      if (error.subCategory !== "crm.associations.NO_ASSOCIATIONS_FOUND" ||
          !error.context?.fromObjectId?.length || !error.context.fromObjectId.every(id => chunk.includes(id))) throw new Error("Lectura incompleta de asociaciones");
      for (const id of error.context.fromObjectId) empty.add(id);
    }
    if ((res.numErrors ?? 0) > (res.errors?.length ?? 0) ||
        chunk.some(id => found.has(id) === empty.has(id))) throw new Error("Lectura incompleta de asociaciones");
    for (const id of empty) out.set(id, []);
    for (const row of res.results ?? []) {
      const ids = row.to.map(t => String(t.toObjectId));
      let after = row.paging?.next?.after;
      const seen=new Set<string>();
      while (after) {
        if (seen.has(after)) throw new Error('Paginación de asociaciones incompleta');
        seen.add(after);
        const page=await gateway<{results:{toObjectId:string|number}[];paging?:{next?:{after?:string}}}>(`/crm/v4/objects/deals/${row.from.id}/associations/${type}?limit=500&after=${encodeURIComponent(after)}`);
        ids.push(...page.results.map(t => String(t.toObjectId)));
        after = page.paging?.next?.after;
      }
      if (ids.some(id => !/^\d+$/.test(id))) throw new Error("ID de actividad inválido");
      out.set(row.from.id, [...new Set(ids)]);
    }
  }
  return out;
}

type ActivityProperties = RawDeal["properties"];

export async function readActivityObjects(type: "deals" | "communications" | "meetings" | "calls" | "emails", ids: string[], properties: string[]) {
  const records = new Map<string, ActivityProperties>();
  for (let index = 0; index < ids.length; index += 100) {
    const batch = ids.slice(index, index + 100);
    const response = await gateway<{ results: RawDeal[]; status?: string; numErrors?: number; errors?: unknown[] }>(
      `/crm/v3/objects/${type}/batch/read`, {
        method: "POST",
        body: JSON.stringify({ inputs: batch.map(id => ({ id })), properties }),
      },
    );
    if ((response.status && response.status !== "COMPLETE") || response.errors?.length || response.numErrors ||
        response.results?.length !== batch.length) throw new Error("Lectura incompleta de actividades");
    const found = new Map(response.results.map(row => [row.id, row.properties]));
    for (const id of batch) {
      const row = found.get(id);
      if (!row) throw new Error("Falta una actividad de HubSpot");
      records.set(id, row);
    }
  }
  return records;
}

function loggedWhatsApp(properties: ActivityProperties): boolean | null {
  return isRecordedWhatsApp(properties["hs_communication_channel_type"], () => {
    const body = (properties["hs_communication_body"] ?? "").replace(/<(?:br\b[^>]*|\/p|\/div|\/li)>/gi, "\n");
    return load(body, {}, false).text();
  });
}

export async function readRegisteredCounts(dealIds: string[], type: "calls" | "emails") {
  const links = await readDealActivityLinks(dealIds, type);
  return new Map([...links].map(([id, ids]) => [id, ids.length]));
}

export async function readWhatsAppCounts(dealIds: string[]) {
  const links = await readDealActivityLinks(dealIds, "communications");
  const records = await readActivityObjects("communications", [...new Set([...links.values()].flat())],
    ["hs_communication_channel_type", "hs_communication_body"]);
  const outcomes = new Map([...records].map(([id, row]) => [id, loggedWhatsApp(row)]));
  return new Map([...links].map(([id, ids]) => {
    const included = ids.map(activityId => outcomes.get(activityId));
    return [id, included.some(value => value == null) ? null : included.filter(value => value === true).length];
  }));
}

async function readOwnerChannel(owners: ReadonlyMap<string, string>, type: "emails" | "calls" | "communications" | "meetings") {
  const links = await readDealActivityLinks([...owners.keys()], type);
  const fields = ["hubspot_owner_id", "hs_timestamp"];
  if (type === "communications") fields.push("hs_communication_channel_type", "hs_communication_body");
  if (type === "meetings") fields.push("hs_meeting_outcome");
  const records = await readActivityObjects(type, [...new Set([...links.values()].flat())], fields);
  return new Map([...owners].map(([id, ownerId]) => {
    const activityIds = links.get(id);
    const summary = activityIds && summarizeOwnerChannel(activityIds, records, ownerId,
      type === "communications" ? loggedWhatsApp : type === "meetings" ? isCompletedOwnerMeeting : () => true);
    return [id, summary];
  }));
}

export async function readDealActivityCounts(ids: string[]): Promise<Record<string, DealOwnerActivity>> {
  const deals = await readActivityObjects("deals", ids, ["pipeline", "hubspot_owner_id"]);
  const owners = new Map<string, string>();
  for (const [id, properties] of deals) {
    const owner = properties["hubspot_owner_id"];
    if (owner && [COMMERCIAL_PIPELINE, SDR_PIPELINE].includes(properties["pipeline"] ?? "")) owners.set(id, owner);
  }
  if (!owners.size) return {};

  const channels = await Promise.allSettled([
    readOwnerChannel(owners, "emails"),
    readOwnerChannel(owners, "communications"),
    readOwnerChannel(owners, "calls"),
    readOwnerChannel(owners, "meetings"),
  ]);
  return Object.fromEntries([...owners.keys()].map(id => {
    const summaries = channels.map(result => result.status === "fulfilled" ? result.value.get(id) : null);
    const [emails, whatsapp, calls, meetings] = summaries;
    const latestAt = summaries.every(summary => summary?.completeDates)
      ? Math.max(...summaries.map(summary => summary?.latestAt ?? 0)) || null
      : null;
    return [id, { emails: emails?.count ?? null, whatsapp: whatsapp?.count ?? null, calls: calls?.count ?? null, meetings: meetings?.count ?? null, latestAt }];
  }));
}
