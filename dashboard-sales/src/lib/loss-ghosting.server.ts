import { LOST_STAGES } from "./commercial-outcomes";
import { readActivityObjects, readDealActivityLinks, readRegisteredCounts, readWhatsAppCounts } from "./deal-activity-associations.server";
import { COMMERCIAL_PIPELINE, getAdoboPropertyHistory, type RawDeal } from "./hubspot.server";
import { completedMeeting, ghostingMeetingWindow, isGhostingLoss, type GhostingActivity } from "./loss-ghosting";
import { corroboratedLossTransition } from "./loss-prior-score";
import { STAGE_FULL_LABELS, STAGE_KEY } from "./pulse.server";

const GHOSTING_REASON_PROPERTY = "razones_de_cierre_perdidos_especifico";
type ActivityProperties = RawDeal["properties"];

async function readGhostingMeetings(eligible: string[], deals: Map<string, ActivityProperties>, now: number) {
  const windows = new Map(eligible.flatMap(id => {
    const deal = deals.get(id)!;
    const window = ghostingMeetingWindow(deal, deal["dealstage"]!, now);
    return window ? [[id, window] as const] : [];
  }));
  const links = await readDealActivityLinks([...windows.keys()], "meetings");
  const records = await readActivityObjects("meetings", [...new Set([...links.values()].flat())],
    ["hs_meeting_outcome", "hs_meeting_start_time", "hs_timestamp"]);

  const result = new Map<string, NonNullable<GhostingActivity["meetings"]>>();
  for (const [id, window] of windows) {
    const completedIds: string[] = [];
    let unverified = 0;
    for (const meetingId of links.get(id)!) {
      const qualifies = completedMeeting(records.get(meetingId)!, window);
      if (qualifies === true) completedIds.push(meetingId);
      else if (qualifies === null) unverified++;
    }
    result.set(id, { completedIds, unverified });
  }
  return result;
}

export async function readLossGhostingActivity(ids: string[]): Promise<Record<string, GhostingActivity>> {
  const deals = await readActivityObjects("deals", ids, ["pipeline", "dealstage", GHOSTING_REASON_PROPERTY, "createdate",
    ...[...LOST_STAGES].map(stage => `hs_v2_date_entered_${stage}`)]);
  const eligible = ids.filter(id => {
    const properties = deals.get(id)!;
    return properties["pipeline"] === COMMERCIAL_PIPELINE && LOST_STAGES.has(properties["dealstage"] ?? "") &&
      isGhostingLoss(properties[GHOSTING_REASON_PROPERTY]);
  });
  if (!eligible.length) return {};

  const now = Date.now();
  const [calls, whatsapp, emails, meetings, history] = await Promise.allSettled([
    readRegisteredCounts(eligible, "calls"),
    readWhatsAppCounts(eligible),
    readRegisteredCounts(eligible, "emails"),
    readGhostingMeetings(eligible, deals, now),
    getAdoboPropertyHistory(eligible, ["dealstage"]),
  ]);

  const count = <T,>(result: PromiseSettledResult<Map<string, T>>, id: string) =>
    result.status === "fulfilled" ? result.value.get(id) ?? null : null;
  const stages = history.status === "fulfilled" ? history.value : null;
  return Object.fromEntries(eligible.map(id => {
    const properties = deals.get(id)!;
    const lostStage = properties["dealstage"]!;
    const previous = stages?.complete ? corroboratedLossTransition(
      lostStage, properties[`hs_v2_date_entered_${lostStage}`], stages.byDeal.get(id)?.["dealstage"], Date.parse(stages.fetchedAt),
    )?.previousStageId : null;
    return [id, {
      calls: count(calls, id), emails: count(emails, id), whatsapp: count(whatsapp, id), meetings: count(meetings, id),
      originStage: previous ? STAGE_KEY.get(previous) ?? STAGE_FULL_LABELS[previous] ?? null : null,
    }];
  }));
}
