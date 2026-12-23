import { expect, test } from "bun:test";
import { isCompletedOwnerMeeting, ownerActivityTotal, summarizeOwnerChannel } from "../src/lib/deal-owner-activity";
import { compareDealSort } from "../src/lib/deal-table-sort";
import type { DealDTO } from "../src/lib/pulse-types";

test("only unique records attributed to the exact current deal owner count", () => {
  const records = new Map([
    ["1", { hubspot_owner_id: "17", hs_timestamp: "2026-12-15T12:00:00Z", channel: "WHATS_APP" }],
    ["2", { hubspot_owner_id: "170", hs_timestamp: "2026-12-18T12:00:00Z", channel: "WHATS_APP" }],
    ["3", { hubspot_owner_id: "17", hs_timestamp: "2026-12-19T12:00:00Z", channel: "SMS" }],
    ["4", { hs_timestamp: "2026-12-19T12:00:00Z" }],
  ]);
  const whatsapp = (record: Record<string, string | null | undefined>) =>
    record["channel"] ? record["channel"] === "WHATS_APP" : null;
  expect(summarizeOwnerChannel(["1", "1", "2", "3", "4"], records, "17", whatsapp))
    .toEqual({ count: 1, latestAt: Date.parse("2026-12-15T12:00:00Z"), completeDates: true });
  expect(summarizeOwnerChannel(["5"], records, "17", whatsapp)).toBeNull();
  expect(summarizeOwnerChannel([], records, "17", whatsapp)?.count).toBe(0);
});

test("the displayed and sortable total sums only complete results for the four channels", () => {
  const activities = {
    a: { emails: 2, whatsapp: 0, calls: 3, meetings: 4, latestAt: null },
    b: { emails: 6, whatsapp: 0, calls: 0, meetings: 0, latestAt: null },
    c: { emails: 8, whatsapp: null, calls: 4, meetings: 0, latestAt: null },
  };
  expect(ownerActivityTotal(activities.a)).toBe(9);
  expect(ownerActivityTotal({ ...activities.a, meetings: null })).toBeNull();
  expect(ownerActivityTotal(activities.c)).toBeNull();
  const rows = [
    { id: "a", activities: 100 },
    { id: "c", activities: 50 },
    { id: "b", activities: 7 },
  ] as DealDTO[];
  rows.sort((a, b) => compareDealSort(a, b, [{ key: "activities", dir: "desc" }], {}, 0, activities));
  expect(rows.map(row => row.id)).toEqual(["a", "b", "c"]);
});


test("meetings count only unique completed activities by the current owner", () => {
  const records = new Map([
    ["1", { hubspot_owner_id: "17", hs_timestamp: "2026-12-15T12:00:00Z", hs_meeting_outcome: "COMPLETED" }],
    ["2", { hubspot_owner_id: "18", hs_timestamp: "2026-12-19T12:00:00Z", hs_meeting_outcome: "COMPLETED" }],
    ["3", { hubspot_owner_id: "17", hs_timestamp: "2026-12-20T12:00:00Z", hs_meeting_outcome: "SCHEDULED" }],
    ["4", { hubspot_owner_id: "17", hs_timestamp: "2026-12-21T12:00:00Z", hs_meeting_outcome: "CANCELED" }],
    ["5", { hubspot_owner_id: "17", hs_timestamp: "2026-12-22T12:00:00Z", hs_meeting_outcome: null }],
  ]);
  expect(summarizeOwnerChannel(["1", "1", "2", "3", "4", "5"], records, "17", isCompletedOwnerMeeting))
    .toEqual({ count: 1, latestAt: Date.parse("2026-12-15T12:00:00Z"), completeDates: true });
  expect(summarizeOwnerChannel(["6"], records, "17", isCompletedOwnerMeeting)).toBeNull();
});
