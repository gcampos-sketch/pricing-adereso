import { expect, test } from "bun:test";
import {
  readMeetingInventory,
  readNativeMeeting,
  refreshedMeetingEdition,
  type NativeMeetingProof,
} from "../src/lib/diio-meeting-source";
import { reconcileCoachingEvents } from "../src/lib/coaching-evidence";
import {
  id,
  transcript,
  analysisId,
  oldAt,
  now,
  scheduledAt,
  window,
  owners,
  baseline,
  proof,
} from "./fixtures/commercial-meeting-evidence";
test("native inventory exhausts exact cursors and rejects duplicates, loops and finite-cap exhaustion", async () => {
  const read = async (path: string) =>
    path.includes("cursor=next")
      ? { meetings: [], next_cursor: null }
      : { meetings: [{ id, scheduled_at: scheduledAt }], next_cursor: "next" };
  expect(await readMeetingInventory(read)).toEqual([{ id, scheduledAt }]);
  await expect(readMeetingInventory(read, 1)).rejects.toThrow("limit");
  await expect(
    readMeetingInventory(async () => ({
      meetings: [{ id, scheduled_at: scheduledAt }],
      next_cursor: "next",
    })),
  ).rejects.toThrow("identity");
  await expect(
    readMeetingInventory(async () => ({ meetings: [], next_cursor: "same" })),
  ).rejects.toThrow("cursor");
  await expect(readMeetingInventory(async () => ({ meetings: [] }))).rejects.toThrow("schema");
});
test("native detail binds endpoint, scheduled instant and transcript analysis, stripping transcript and tracker bodies", async () => {
  const paths: string[] = [];
  const source = await readNativeMeeting(
    async (path) => {
      paths.push(path);
      return path.includes("transcript_playbooks")
        ? {
            id: analysisId,
            transcript_id: transcript,
            status: "finished",
            playbook: proof().analysis!.playbook,
            tracker_values: { private: "secret" },
          }
        : {
            name: "Reunión",
            scheduled_at: scheduledAt,
            analyzed_status: "finished",
            last_transcript_id: transcript,
            transcript: "secret",
            participants: [
              { role: "seller", email: "gcampos@adere.so", speak_time: 20 },
              { role: "customer", email: "client@example.com", speak_time: 1 },
            ],
          };
    },
    { id, scheduledAt },
    now,
  );
  expect(paths).toEqual([
    `/v1/meetings/${id}`,
    `/v1/transcript_playbooks?transcript_id=${transcript}`,
  ]);
  expect(source.analysis?.id).toBe(analysisId);
  expect(source.externalSpeech).toBe(true);
  expect(source.sellers).toEqual([{ email: "gcampos@adere.so", seconds: 20 }]);
  expect(JSON.stringify(source)).not.toContain("secret");
  expect(JSON.stringify(source)).not.toContain("client@example.com");
  await expect(
    readNativeMeeting(
      async () => ({ id: transcript, name: "X", scheduled_at: scheduledAt }),
      { id, scheduledAt },
      now,
    ),
  ).rejects.toThrow("changed");
  await expect(
    readNativeMeeting(
      async (path) =>
        path.includes("transcript_playbooks")
          ? { id: analysisId, transcript_id: id, status: "finished" }
          : {
              name: "X",
              scheduled_at: scheduledAt,
              analyzed_status: "finished",
              last_transcript_id: transcript,
            },
      { id, scheduledAt },
      now,
    ),
  ).rejects.toThrow("identity");
});
test("zero speech, invitation alone, unfinished analysis and ambiguous owner identities never attest a commercial meeting", () => {
  const previous = baseline();
  expect(
    refreshedMeetingEdition(previous, [{ ...proof(), externalSpeech: false }], window, now, owners)
      .meetings.events,
  ).toHaveLength(0);
  expect(
    refreshedMeetingEdition(previous, [{ ...proof(), analysis: null }], window, now, owners)
      .meetings.events,
  ).toHaveLength(0);
  expect(
    refreshedMeetingEdition(previous, [proof()], window, now, [
      ...owners,
      { ...owners[0]!, id: "82596016" },
    ]).meetings.events,
  ).toHaveLength(0);
  expect(
    refreshedMeetingEdition(
      previous,
      [{ ...proof(), sellers: [{ email: "other@adere.so", seconds: 20 }] }],
      window,
      now,
      owners,
    ).meetings.events,
  ).toHaveLength(0);
});
test("refresh preserves original coaching cut, historical meetings and source identity without inventing new associations", () => {
  const previous = baseline();
  previous.meetings.events.push({
    ...previous.meetings.events[0]!,
    id: transcript,
    date: "2026-08-01",
    startedAt: "2026-08-01T13:00:00Z",
  });
  const edition = refreshedMeetingEdition(
    previous,
    [proof(), { ...proof(), id: analysisId }],
    window,
    now,
    owners,
  );
  expect(edition.coaching).toEqual(previous.coaching);
  expect(previous.meetings.fetchedAt).toBe(oldAt);
  expect(edition.meetings.events.find((e) => e.id === transcript)).toEqual({
    ...previous.meetings.events[1],
    sourceCheckedAt: oldAt,
  });
  expect(edition.meetings.events.find((e) => e.id === analysisId)?.dealIds).toEqual([]);
  expect(edition.meetings.events.find((e) => e.id === id)?.nativeEvidence?.analysisId).toBe(
    analysisId,
  );
  expect(edition.meetings.complete).toBe(false);
  expect(edition.meetings.nativeSync?.refreshed).toBe(2);
});
test("internal-playbook contradiction remains pending coaching, and a newer unverified playbook version remains unknown", () => {
  const p = proof();
  p.analysis!.playbook!.name = "Coordinación Interna";
  const edition = refreshedMeetingEdition(baseline(), [p], window, now, owners);
  const result = reconcileCoachingEvents(
    edition.coaching.candidates,
    edition.meetings,
    [{ id: owners[0]!.id, email: owners[0]!.email, name: "Gonzalo" }],
    new Map([["dolor", "Dolor"]]),
  );
  expect(result.rows).toHaveLength(0);
  expect(result.pending[0]?.reason).toContain("conflicto");
  const changed = proof();
  changed.analysis!.playbook!.version = 5;
  expect(
    refreshedMeetingEdition(baseline(), [changed], window, now, owners).meetings.events[0]?.type,
  ).toBe("unknown");
});
test("an unread historical coaching meeting keeps its original evidence rather than disappearing", () => {
  const previous = baseline();
  previous.meetings.events[0]!.date = "2026-08-01";
  previous.meetings.events[0]!.startedAt = "2026-08-01T13:00:00Z";
  const updated = refreshedMeetingEdition(previous, [], window, now, owners);
  expect(updated.meetings.events).toEqual(
    previous.meetings.events.map((event) => ({ ...event, sourceCheckedAt: oldAt })),
  );
  expect(updated.coaching).toEqual(previous.coaching);
});
test("a contemporaneous meeting absent from the new inventory remains dated and explicitly unresolved", () => {
  const previous = baseline(),
    updated = refreshedMeetingEdition(previous, [], window, now, owners);
  expect(updated.meetings.events[0]).toEqual({
    ...previous.meetings.events[0],
    sourceCheckedAt: oldAt,
  });
  expect(updated.meetings.nativeSync?.unlistedInWindow).toBe(1);
  expect(updated.meetings.unresolved).toBe(1);
  const later = refreshedMeetingEdition(updated, [], window, "2026-12-23T01:00:00.000Z", owners);
  expect(later.meetings.events[0]?.sourceCheckedAt).toBe(oldAt);
  expect(later.coaching.fetchedAt).toBe(oldAt);
});
test("an explicitly absent native analysis stays pending, and zero seller speech cannot qualify", async () => {
  const source = await readNativeMeeting(
    async (path) => {
      if (path.includes("transcript_playbooks")) throw Error("Diio 404");
      return {
        name: "Reunión",
        scheduled_at: scheduledAt,
        analyzed_status: "finished",
        last_transcript_id: transcript,
        participants: [],
      };
    },
    { id, scheduledAt },
    now,
  );
  expect(source.analysis).toBeNull();
  expect(
    refreshedMeetingEdition(baseline(), [source], window, now, owners).meetings.unresolved,
  ).toBe(1);
  expect(
    refreshedMeetingEdition(
      baseline(),
      [{ ...proof(), sellers: [{ email: "gcampos@adere.so", seconds: 0 }] }],
      window,
      now,
      owners,
    ).meetings.events,
  ).toHaveLength(0);
});
