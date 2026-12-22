/** Read-only native Diio evidence. Authentication belongs to the existing opportunity worker. */
import { classificationFromDiio, diioMeetingDate } from "./diio-meeting-evidence";
import { parseCommercialEvidence, type CommercialEvidence } from "./commercial-evidence";
import { roleOfOwner } from "./owner-roles";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const timestamp = (value: unknown): value is string =>
  typeof value === "string" &&
  /(?:Z|[+-]\d\d:?\d\d)$/i.test(value) &&
  Number.isFinite(Date.parse(value));
const uuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
export type NativeMeetingReference = { id: string; scheduledAt: string };
export type NativeMeetingProof = {
  id: string;
  name: string;
  scheduledAt: string;
  checkedAt: string;
  transcriptId: string | null;
  analysis: {
    id: string;
    transcriptId: string;
    status: string;
    playbook: { id: string; name: string; version: number } | null;
  } | null;
  externalSpeech: boolean;
  sellers: { email: string; seconds: number }[];
};
export type NativeRead = (path: string) => Promise<any>;

/** A full inventory, never a creation-date filter mislabeled as an update cursor. */
export async function readMeetingInventory(
  read: NativeRead,
  maxPages = 100,
): Promise<NativeMeetingReference[]> {
  const meetings = new Map<string, NativeMeetingReference>(),
    cursors = new Set<string>();
  let cursor = "";
  for (let page = 0; page < maxPages; page++) {
    const result = await read(`/v1/meetings?${new URLSearchParams({ limit: "100", cursor })}`);
    if (
      !Array.isArray(result?.meetings) ||
      !(result.next_cursor === null || typeof result.next_cursor === "string")
    )
      throw Error("Diio meeting inventory schema");
    for (const row of result.meetings) {
      if (!uuid(row?.id) || !timestamp(row.scheduled_at) || meetings.has(row.id.toLowerCase()))
        throw Error("Diio meeting inventory identity");
      meetings.set(row.id.toLowerCase(), {
        id: row.id.toLowerCase(),
        scheduledAt: row.scheduled_at,
      });
    }
    if (result.next_cursor === null) return [...meetings.values()];
    if (!result.next_cursor || cursors.has(result.next_cursor))
      throw Error("Diio meeting inventory cursor");
    cursors.add(result.next_cursor);
    cursor = result.next_cursor;
  }
  throw Error("Diio meeting inventory limit");
}

/** Whitelist identities and positive recorded speech; no transcripts, tracker text or external emails. */
export async function readNativeMeeting(
  read: NativeRead,
  reference: NativeMeetingReference,
  checkedAt: string,
): Promise<NativeMeetingProof> {
  if (!uuid(reference.id) || !timestamp(checkedAt)) throw Error("Diio meeting request identity");
  const row = await read(`/v1/meetings/${reference.id}`);
  if (
    (row?.id !== undefined && row.id?.toLowerCase() !== reference.id) ||
    !timestamp(row?.scheduled_at) ||
    Date.parse(row.scheduled_at) !== Date.parse(reference.scheduledAt) ||
    typeof row.name !== "string"
  )
    throw Error("Diio meeting detail changed");
  let analysis: NativeMeetingProof["analysis"] = null;
  const transcriptId = uuid(row.last_transcript_id) ? row.last_transcript_id.toLowerCase() : null;
  if (row.analyzed_status === "finished" && transcriptId) {
    let source;
    try {
      source = await read(
        `/v1/transcript_playbooks?${new URLSearchParams({ transcript_id: transcriptId })}`,
      );
    } catch (error) {
      if (!(error instanceof Error && error.message === "Diio 404")) throw error;
    }
    if (source !== undefined) {
      if (
        !uuid(source?.id) ||
        source.transcript_id?.toLowerCase() !== transcriptId ||
        typeof source.status !== "string"
      )
        throw Error("Diio analysis identity");
      const p = source.playbook;
      const playbook =
        uuid(p?.id) && typeof p.name === "string" && Number.isInteger(p.version) && p.version > 0
          ? { id: p.id.toLowerCase(), name: p.name.slice(0, 300), version: p.version }
          : null;
      analysis = { id: source.id.toLowerCase(), transcriptId, status: source.status, playbook };
    }
  }
  const speakers = Array.isArray(row.participants)
    ? row.participants.filter(
        (p: any) =>
          typeof p?.speak_time === "number" &&
          Number.isFinite(p.speak_time) &&
          p.speak_time > 0 &&
          typeof p.email === "string",
      )
    : [];
  const externalSpeech = speakers.some(
    (p: any) =>
      p.role === "customer" &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) &&
      !p.email.trim().toLowerCase().endsWith("@adere.so"),
  );
  const sellers = speakers
    .filter((p: any) => p.role === "seller" && /^[^\s@]+@adere\.so$/i.test(p.email.trim()))
    .map((p: any) => ({ email: p.email.trim().toLowerCase(), seconds: p.speak_time }));
  return {
    id: reference.id,
    name: row.name.slice(0, 500),
    scheduledAt: row.scheduled_at,
    checkedAt,
    transcriptId,
    analysis,
    externalSpeech,
    sellers,
  };
}

/** Only this window is refreshed. Other dates and all coaching/Calendar cuts stay historical. */
export function refreshedMeetingEdition(
  previous: CommercialEvidence,
  records: NativeMeetingProof[],
  window: { start: string; end: string },
  checkedAt: string,
  owners: {
    id: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    archived?: boolean;
  }[],
): CommercialEvidence {
  const now = Date.parse(checkedAt);
  if (
    !timestamp(checkedAt) ||
    !timestamp(window.start) ||
    !timestamp(window.end) ||
    Date.parse(window.start) >= Date.parse(window.end)
  )
    throw Error("Diio source window");
  const old = new Map(previous.meetings.events.map((event) => [event.id, event]));
  const refreshed = new Set(records.map((row) => row.id));
  if (refreshed.size !== records.length) throw Error("Diio duplicate proof");
  // A missing inventory row cannot undo a previously corroborated meeting.
  const events = previous.meetings.events
    .filter((event) => !refreshed.has(event.id))
    .map((event) => ({
      ...event,
      sourceCheckedAt:
        event.sourceCheckedAt ?? event.nativeEvidence?.checkedAt ?? previous.meetings.fetchedAt,
    }));
  const retainedHistorical = events.length;
  const unlistedInWindow = events.filter(
    (event) =>
      event.date.slice(0, 10) >= window.start.slice(0, 10) &&
      event.date.slice(0, 10) < window.end.slice(0, 10),
  ).length;
  let unresolved = unlistedInWindow;
  let nativeMatched = 0;
  for (const proof of records) {
    const date = diioMeetingDate(proof.scheduledAt, now),
      analysis = proof.analysis;
    const participants = proof.externalSpeech
      ? proof.sellers
          .filter((seller) => Number.isFinite(seller.seconds) && seller.seconds > 0)
          .flatMap((seller) => {
            const matches = owners.filter(
              (owner) =>
                !owner.archived &&
                owner.email?.trim().toLowerCase() === seller.email &&
                roleOfOwner(owner.id),
            );
            const owner = matches.length === 1 ? matches[0] : null;
            return owner
              ? [
                  {
                    ownerId: owner.id,
                    name: [owner.firstName, owner.lastName].filter(Boolean).join(" ") || owner.id,
                  },
                ]
              : [];
          })
      : [];
    if (!date || analysis?.status !== "finished" || !analysis.playbook || !participants.length) {
      unresolved++;
      continue;
    }
    const classification = classificationFromDiio(analysis);
    // External speech with a native internal playbook is contradictory evidence, not a reclassification.
    const conflict = analysis.playbook.name === "Coordinación Interna";
    const prior = old.get(proof.id);
    nativeMatched++;
    events.push({
      id: proof.id,
      date,
      type: classification.type,
      dealIds: prior?.dealIds ?? [],
      name: proof.name,
      startedAt: proof.scheduledAt,
      sourceCheckedAt: proof.checkedAt,
      diioUrl: `https://adereso.diio.com/meetings/${proof.id}`,
      classification: conflict
        ? "Clasificación interna de Diio en conflicto con participación comercial externa; pendiente de revisión"
        : classification.classification,
      participants: [...new Map(participants.map((p) => [p.ownerId, p])).values()],
      companies: prior?.companies ?? [],
      companyAttributionComplete: prior?.companyAttributionComplete ?? false,
      nativeEvidence: {
        checkedAt: proof.checkedAt,
        analysisId: analysis.id,
        transcriptId: analysis.transcriptId,
        playbookId: analysis.playbook.id,
        playbookName: analysis.playbook.name,
        playbookVersion: analysis.playbook.version,
        qualification: conflict ? "classification_conflict" : "verified",
        association: prior?.dealIds.length ? "historical_verified" : "unlinked",
        ...(prior?.dealIds.length
          ? {
              associationSourceAt:
                prior.nativeEvidence?.associationSourceAt ?? previous.meetings.fetchedAt,
            }
          : {}),
      },
    });
  }
  const meetingDate = new Date(now).toISOString();
  return parseCommercialEvidence({
    ...previous,
    sourceAt: new Date(
      Math.max(
        now,
        Date.parse(previous.coaching.fetchedAt),
        Date.parse(previous.meetings.coverage?.calendarCheckedAt ?? "") || 0,
      ),
    ).toISOString(),
    meetings: {
      ...previous.meetings,
      fetchedAt: meetingDate,
      events: events.sort((a, b) => a.id.localeCompare(b.id)),
      complete: false,
      unresolved,
      conflicts: events.filter(
        (event) => event.nativeEvidence?.qualification === "classification_conflict",
      ).length,
      nativeSync: {
        checkedAt: meetingDate,
        start: window.start,
        end: window.end,
        refreshed: records.length,
        retainedHistorical,
        unlistedInWindow,
        complete: true,
      },
      validation: {
        listed: records.length,
        linked: events.filter((e) => e.dealIds.length).length,
        pending: unresolved,
        classified: events.filter((e) => e.type !== "unknown").length,
        nativeCompleted: records.filter((r) => r.analysis?.status === "finished").length,
        nativeMatched,
      },
    },
  });
}
