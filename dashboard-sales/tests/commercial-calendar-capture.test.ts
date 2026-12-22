import { expect, test } from "bun:test";
import {
  refreshCalendarEvidence,
  parseCalendarCapture,
} from "../src/lib/commercial-calendar-capture";
import { buildMeetingCoverage } from "../src/lib/meeting-coverage";
import { assertEvidenceCutsPreserved } from "../src/lib/commercial-evidence";
import { baseline, now, oldAt, scheduledAt, window } from "./fixtures/commercial-meeting-evidence";
const eventId = "exact-event",
  calendarId = "gcampos@adere.so",
  url = `https://calendar.google.com/calendar/event?eid=${btoa(eventId + " " + calendarId)}`;
function capture() {
  return {
    schema: "commercial-calendar-capture/v1",
    provider: "google-calendar-mcp",
    checkedAt: now,
    ...window,
    calendars: [
      {
        id: calendarId,
        complete: true,
        pages: [{ count: 1, hasNext: false }],
        allDayCount: 0,
        events: [
          {
            id: eventId,
            name: "Cita",
            status: "confirmed",
            start: scheduledAt,
            end: "2026-10-08T11:00:00-03:00",
            url,
            organizer: calendarId,
          },
        ],
      },
    ],
  };
}
function prior() {
  const edition = baseline();
  edition.meetings.coverage = buildMeetingCoverage(
    [
      {
        hubspotMeetingId: "456",
        name: "Actividad",
        startedAt: scheduledAt,
        outcome: "COMPLETED",
        dealIds: ["123"],
        ownerId: "331766554",
        externalUrl: url,
        recordingUrl: null,
      },
    ],
    { checkedAt: oldAt, ...window, complete: false, calendars: [] },
    edition.meetings,
    { checkedAt: oldAt, ...window, complete: false },
  );
  return edition;
}
test("connected Calendar refresh changes only Calendar cut and exact scheduling evidence; source bodies and unrelated entries never enter edition", () => {
  const previous = prior(),
    input = capture();
  input.calendars[0]!.events.push({
    ...input.calendars[0]!.events[0]!,
    id: "unrelated",
    name: "PRIVATE_UNASSOCIATED",
  });
  input.calendars[0]!.pages[0]!.count++;
  const updated = refreshCalendarEvidence(previous, input, Date.parse(now));
  expect(updated.meetings.fetchedAt).toBe(oldAt);
  expect(updated.coaching).toEqual(previous.coaching);
  expect(updated.meetings.coverage?.checkedAt).toBe(oldAt);
  expect(updated.meetings.coverage?.calendarCheckedAt).toBe(now);
  expect(updated.sourceAt).toBe(now);
  expect(updated.meetings.coverage?.events[0]?.calendarState).toBe("verified");
  expect(JSON.stringify(updated)).not.toContain("PRIVATE_UNASSOCIATED");
  expect(previous.meetings.coverage?.calendarCount).toBe(0);
});
test("open/inconsistent pages, duplicate IDs and failed calendars cannot become complete coverage", () => {
  const input = capture();
  input.calendars[0]!.pages[0]!.hasNext = true;
  expect(() => parseCalendarCapture(input)).toThrow();
  input.calendars[0]!.pages[0]!.hasNext = false;
  input.calendars[0]!.events.push(input.calendars[0]!.events[0]!);
  input.calendars[0]!.pages[0]!.count = 2;
  expect(() => parseCalendarCapture(input)).toThrow();
  const incomplete: any = capture();
  incomplete.calendars[0].complete = false;
  expect(() => parseCalendarCapture(incomplete)).toThrow();
});
test("cancelled or rescheduled invitation never changes recorded Diio attendance and cannot verify original instant", () => {
  const previous = prior(),
    input = capture();
  input.calendars[0]!.events[0]!.status = "cancelled";
  const updated = refreshCalendarEvidence(previous, input, Date.parse(now));
  expect(updated.meetings.events).toEqual(previous.meetings.events);
  expect(updated.meetings.coverage?.events[0]?.calendarState).toBe("cancelled");
  input.calendars[0]!.events[0]!.status = "confirmed";
  input.calendars[0]!.events[0]!.start = "2026-10-08T12:00:00-03:00";
  expect(
    refreshCalendarEvidence(previous, input, Date.parse(now)).meetings.coverage?.events[0]
      ?.calendarState,
  ).toBe("different_date");
});
test("future or backwards Calendar cuts are rejected rather than renewed by publication time", () => {
  const input = capture();
  expect(() => refreshCalendarEvidence(prior(), input, Date.parse(oldAt))).toThrow("futuro");
  input.checkedAt = "2026-11-01T12:00:00.000Z";
  expect(() => refreshCalendarEvidence(prior(), input, Date.parse(now))).toThrow("anterior");
});
test("a later Calendar cut cannot promote an older Diio or coaching snapshot over the current source", () => {
  const current = refreshCalendarEvidence(prior(), capture(), Date.parse(now));
  current.meetings.fetchedAt = "2026-12-21T12:00:00.000Z";
  const older = structuredClone(current);
  older.meetings.fetchedAt = oldAt;
  older.sourceAt = "2026-12-22T02:00:00.000Z";
  older.meetings.coverage!.calendarCheckedAt = older.sourceAt;
  expect(() => assertEvidenceCutsPreserved(current, older)).toThrow("corte vigente");
  expect(() =>
    assertEvidenceCutsPreserved(current, {
      ...current,
      coaching: { ...current.coaching, fetchedAt: "2026-10-01T03:00:00.000Z" },
    }),
  ).toThrow();
});
test("a Calendar capture older than the latest Diio cut requests a fresh connected read before any insertion", () => {
  const previous = prior();
  previous.meetings.fetchedAt = "2026-12-22T02:00:00.000Z";
  previous.sourceAt = previous.meetings.fetchedAt;
  expect(() =>
    refreshCalendarEvidence(previous, capture(), Date.parse("2026-12-22T03:00:00.000Z")),
  ).toThrow("relee Calendar");
});
