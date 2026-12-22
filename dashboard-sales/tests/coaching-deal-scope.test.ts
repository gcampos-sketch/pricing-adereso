import { expect, test } from "bun:test";
import { scopeCoachingDealEvidence } from "../src/lib/coaching-deal-scope.server";
import { parseCommercialEvidence } from "../src/lib/commercial-evidence";
import { reconcileCoachingEvents } from "../src/lib/coaching-evidence";
import { baseline, analysisId } from "./fixtures/commercial-meeting-evidence";

const pipeline = "93085851",
  at = "2026-12-22T13:00:00.000Z";
const docs = [
  "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
];
const foreignMeeting = "44444444-4444-4444-8444-444444444444";
const row = (id: string, archived = false, p = pipeline) => ({
  id,
  archived,
  properties: { pipeline: p },
});
function edition() {
  const value = baseline(),
    original = value.coaching.candidates[0]!;
  value.coaching.candidates = [
    { ...original, sourceDocument: docs[0] },
    {
      ...original,
      sourceDocument: docs[1],
      eventKey: "coaching-improvement/" + analysisId,
      meetingId: analysisId,
      dealId: "999",
    },
    {
      ...original,
      sourceDocument: docs[2],
      eventKey: "coaching-improvement/" + foreignMeeting,
      meetingId: foreignMeeting,
      dealId: "888",
      dealName: "Nombre ajeno privado",
      evidence: "Cuerpo ajeno privado",
    },
  ] as typeof value.coaching.candidates;
  value.coaching.memoryCapture = {
    schema: "coaching-memory-verification/v1",
    provider: "adereso-memory-mcp",
    method: "literal-tag-cardinality",
    startedAt: value.coaching.fetchedAt,
    checkedAt: value.coaching.fetchedAt,
    documents: 3,
    inventoryHash: "a".repeat(64),
    contentHash: "b".repeat(64),
  };
  return parseCommercialEvidence(value);
}
const reads = () => ({
  batch: async (ids: string[]) => ({ status: "COMPLETE", results: ids.map((id) => row(id)) }),
  exact: async (id: string, archived: boolean) =>
    id === "999" ? (archived ? row(id, true) : null) : row(id, false, "other"),
});
test("a complete coaching read isolates foreign-only metadata and retains native archived Commercial as historical with no fabricated link", async () => {
  const previous = edition(),
    result = await scopeCoachingDealEvidence(previous, reads(), pipeline, () => Date.parse(at));
  expect(result.meetings).toEqual(previous.meetings);
  expect(result.coaching.memoryCapture?.documents).toBe(3);
  expect(result.coaching.candidates).toHaveLength(2);
  expect(result.coaching.candidates[1]?.nativeDealArchived).toBe(true);
  expect(result.coaching.candidates[1]?.nativeDealCheckedAt).toBe(at);
  expect(result.coaching.quarantine).toEqual([
    {
      sourceDocument: docs[2],
      eventKey: "coaching-improvement/" + foreignMeeting,
      reason: "outside_commercial_pipeline",
      checkedAt: at,
    },
  ]);
  expect(JSON.stringify(result)).not.toContain("ajeno privado");
  const owners = [{ id: "331766554", name: "Gonzalo" }],
    labels = new Map([["dolor", "Dolor"]]);
  const validation = reconcileCoachingEvents(
    [
      ...result.coaching.candidates,
      { ...previous.coaching.candidates[2]!, persisted: true, status: "abordado" },
    ],
    result.meetings,
    owners,
    labels,
    result.coaching.quarantine,
  );
  expect(validation.rows).toHaveLength(1);
  expect(validation.pending).toHaveLength(2);
  expect(validation.pending.some((p) => p.reason.includes("archivado"))).toBe(true);
  expect(
    validation.pending.filter((p) => p.eventKey === "coaching-improvement/" + foreignMeeting),
  ).toHaveLength(1);
});
test("a fully corroborated archived historical event is explicitly labeled, never treated as an active deal", async () => {
  const input = edition();
  input.meetings.events.push({ ...input.meetings.events[0]!, id: analysisId, dealIds: [] });
  const scoped = await scopeCoachingDealEvidence(input, reads(), pipeline, () => Date.parse(at));
  // Scope checking never invents this association. Only independently verified meeting evidence can supply it.
  const meetings = structuredClone(scoped.meetings);
  meetings.events[1]!.dealIds = ["999"];
  const result = reconcileCoachingEvents(
    scoped.coaching.candidates,
    meetings,
    [{ id: "331766554", name: "Gonzalo" }],
    new Map([["dolor", "Dolor"]]),
    scoped.coaching.quarantine,
  );
  expect(result.rows.find((r) => r.dealId === "999")?.dealArchived).toBe(true);
  expect(scoped.meetings.events[1]!.dealIds).toEqual([]);
});
test("meeting and Calendar batches fail closed on missing, duplicate, partial, foreign, archived or upstream failures", async () => {
  for (const batch of [
    async () => ({ status: "COMPLETE", results: [] }),
    async () => ({ status: "PENDING", results: [row("123")] }),
    async () => ({ status: "COMPLETE", results: [row("123"), row("123")] }),
    async () => ({ status: "COMPLETE", results: [row("123", false, "other")] }),
    async () => ({ status: "COMPLETE", results: [row("123", true)] }),
    async () => ({
      status: "COMPLETE",
      results: [row("123")],
      errors: [{ category: "OBJECT_NOT_FOUND" }],
    }),
    async () => {
      throw Error("transport");
    },
  ])
    await expect(
      scopeCoachingDealEvidence(edition(), { ...reads(), batch }, pipeline, () => Date.parse(at)),
    ).rejects.toThrow();
});
test("auth, transport and malformed exact reads block the edition rather than laundering them into quarantine", async () => {
  for (const exact of [
    async () => {
      throw Error("401");
    },
    async () => {
      throw Error("403");
    },
    async () => {
      throw Error("429");
    },
    async () => {
      throw Error("503");
    },
    async () => row("wrong"),
    async () => ({ id: "999", properties: { pipeline } }),
  ])
    await expect(
      scopeCoachingDealEvidence(edition(), { ...reads(), exact }, pipeline, () => Date.parse(at)),
    ).rejects.toThrow();
});
test("only explicit absence in both exact native reads becomes unavailable quarantine; restored-between-reads conflicts block", async () => {
  const absent = await scopeCoachingDealEvidence(
    edition(),
    { ...reads(), exact: async () => null },
    pipeline,
    () => Date.parse(at),
  );
  expect(absent.coaching.quarantine?.map((q) => q.reason)).toEqual([
    "native_deal_unavailable",
    "native_deal_unavailable",
  ]);
  await expect(
    scopeCoachingDealEvidence(
      edition(),
      { ...reads(), exact: async (_id, archived) => (archived ? row(_id, false) : null) },
      pipeline,
      () => Date.parse(at),
    ),
  ).rejects.toThrow();
});
test("shared event identity cannot reenter from an accepted copy when another source is quarantined", async () => {
  const input = edition();
  input.coaching.candidates[2]!.eventKey = input.coaching.candidates[0]!.eventKey;
  input.coaching.candidates[2]!.meetingId = input.coaching.candidates[0]!.meetingId;
  const result = await scopeCoachingDealEvidence(input, reads(), pipeline, () => Date.parse(at));
  expect(result.coaching.quarantine).toHaveLength(2);
  expect(result.coaching.candidates).toHaveLength(1);
  expect(result.coaching.quarantine?.some((q) => q.reason === "event_scope_conflict")).toBe(true);
  const validation = reconcileCoachingEvents(result.coaching.candidates, result.meetings, [{id:'331766554',name:'Gonzalo'}], new Map([['dolor','Dolor']]), result.coaching.quarantine);
  const pending = validation.pending.filter(row=>row.eventKey===input.coaching.candidates[0]!.eventKey);
  expect(pending).toHaveLength(1);
  expect(pending[0]!.reason).toContain('distinto ámbito');
  expect(pending[0]!.reason).toContain('fuera de Comercial');
});
test("source closure rejects missing/duplicate identities and refuses extra quarantined evidence fields", async () => {
  const result = await scopeCoachingDealEvidence(edition(), reads(), pipeline, () =>
    Date.parse(at),
  );
  const missing = structuredClone(result);
  missing.coaching.quarantine = [];
  expect(() => parseCommercialEvidence(missing)).toThrow();
  const duplicate = structuredClone(result);
  duplicate.coaching.quarantine![0]!.sourceDocument = docs[0]!;
  expect(() => parseCommercialEvidence(duplicate)).toThrow();
  const body = structuredClone(result) as any;
  body.coaching.quarantine[0].evidence = "not allowed";
  expect(() => parseCommercialEvidence(body)).toThrow();
  const undated = structuredClone(result);
  delete undated.coaching.candidates[1]!.nativeDealCheckedAt;
  expect(() => parseCommercialEvidence(undated)).toThrow("fechada");
});
test("native scope checks replace stale input archive markers instead of trusting them", async () => {
  const input = edition();
  input.coaching.candidates[0]!.nativeDealArchived = true;
  input.coaching.candidates[0]!.nativeDealCheckedAt = input.coaching.fetchedAt;
  const result = await scopeCoachingDealEvidence(input, reads(), pipeline, () => Date.parse(at));
  expect(result.coaching.candidates[0]).not.toHaveProperty("nativeDealArchived");
  expect(result.coaching.candidates[0]).not.toHaveProperty("nativeDealCheckedAt");
});
