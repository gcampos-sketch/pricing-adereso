import { expect, test } from "bun:test";
import {
  coachingEditionDealIds,
  validateCoachingMemoryCapture,
  refreshCoachingMemoryEvidence,
} from "../src/lib/coaching-memory-capture.server";
import { parseCommercialEvidence } from "../src/lib/commercial-evidence";
import { reconcileCoachingEvents } from "../src/lib/coaching-evidence";
import { baseline, id, analysisId, owners } from "./fixtures/commercial-meeting-evidence";

const a = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  b = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const startedAt = "2026-12-22T02:26:00.000Z",
  readAt = "2026-12-22T02:27:00.000Z",
  checkedAt = "2026-12-22T02:28:00.000Z";
const now = Date.parse("2026-12-22T03:00:00.000Z");
function raw(documentId: string, meetingId: string) {
  const body = [
    "Coaching improvement opportunity event",
    "AE: Gonza (gcampos@adere.so)",
    "Reunión: Reunión sintética",
    "Diio ID: " + meetingId,
    "Fecha: 2026-10-08",
    "Tipo: tipo_b",
    "Etapa: 1. Levantamiento",
    "Deal ID: 123",
    "Deal: Cuenta sintética",
    "Deal URL: https://app.hubspot.com/contacts/23480943/record/0-3/123",
    "Categoría: Dolor",
    "Categoría key: dolor",
    "Evidencia: Verificar la necesidad con el cliente.",
    "Regla de honestidad: no inferir categorías.",
  ].join("\n");
  return `# Evento sintético\n- **ID**: ${documentId}\n- **Namespace**: adereso\n- **Type**: MemoryType.BUSINESS_KNOWLEDGE\n- **External ID**: coaching-improvement/${meetingId}\n- **Tags**: coaching-improvement, tipo_b\n- **Total lines**: 14\n\n${body}`;
}
function capture() {
  const boundary = {
    stats:
      "**Total documents**: 2\n\n- **namespace**: adereso (2)\n- **tags**: coaching-improvement (2)",
    listing: `Found 2 match(es):\n\n- **Uno:1** \`Coaching improvement opportunity event\`  (doc: ${a})\n- **Dos:1** \`Coaching improvement opportunity event\`  (doc: ${b})`,
  };
  return {
    schema: "commercial-coaching-memory-capture/v1",
    provider: "adereso-memory-mcp",
    namespace: "adereso",
    tag: "coaching-improvement",
    pattern: "Coaching improvement opportunity event",
    limit: 1000,
    startedAt,
    checkedAt,
    before: structuredClone(boundary),
    after: structuredClone(boundary),
    documents: [
      { documentId: a, readAt, text: raw(a, id) },
      { documentId: b, readAt, text: raw(b, analysisId) },
    ],
  };
}
test("literal enumeration is closed only by an equal independent exact-tag census and complete exact-ID reads", () => {
  const value = validateCoachingMemoryCapture(capture(), now);
  expect(value.ids).toEqual([a, b]);
  expect(value.documents).toHaveLength(2);
});
test("truncated, duplicate, changed, limited and unsupported inventories cannot refresh coaching", () => {
  for (const mutate of [
    (c: ReturnType<typeof capture>) => {
      c.before.stats = c.before.stats.replace("documents**: 2", "documents**: 3");
    },
    (c: ReturnType<typeof capture>) => {
      c.after.listing = c.after.listing.replace(b, a);
    },
    (c: ReturnType<typeof capture>) => {
      c.after.listing = c.after.listing.replace(a, "cccccccc-cccc-4ccc-8ccc-cccccccccccc");
    },
    (c: ReturnType<typeof capture>) => {
      c.before.stats = c.before.stats
        .replaceAll("(2)", "(1000)")
        .replace("documents**: 2", "documents**: 1000");
    },
    (c: ReturnType<typeof capture>) => {
      c.documents.pop();
    },
    (c: ReturnType<typeof capture>) => {
      c.documents[1] = c.documents[0]!;
    },
  ]) {
    const value = capture();
    mutate(value);
    expect(() => validateCoachingMemoryCapture(value, now)).toThrow();
  }
});
test("exact source namespace, tag, full line count and real read window are verified for every document", () => {
  for (const mutate of [
    (c: ReturnType<typeof capture>) => {
      c.documents[0]!.text = c.documents[0]!.text.replace(
        "coaching-improvement, tipo_b",
        "unrelated, tipo_b",
      );
    },
    (c: ReturnType<typeof capture>) => {
      c.documents[0]!.text = c.documents[0]!.text.replace(
        "Namespace**: adereso",
        "Namespace**: otro",
      );
    },
    (c: ReturnType<typeof capture>) => {
      c.documents[0]!.text = c.documents[0]!.text.replace(
        "Total lines**: 14",
        "Total lines**: 14 (showing 1-5)",
      );
    },
    (c: ReturnType<typeof capture>) => {
      c.documents[0]!.text += "\nCuerpo añadido fuera del contrato";
    },
    (c: ReturnType<typeof capture>) => {
      c.documents[0]!.readAt = "2026-12-22T02:29:00Z";
    },
    (c: ReturnType<typeof capture>) => {
      c.checkedAt = "2026-12-23T02:28:00Z";
    },
  ]) {
    const value = capture();
    mutate(value);
    expect(() => validateCoachingMemoryCapture(value, now)).toThrow();
  }
});
test("refresh changes coaching only, retains historical event dates and exposes verified reading without inventing a score or meeting type", () => {
  const previous = baseline(),
    ownersWithNames = owners.map((owner) => ({ ...owner, name: "Gonza" }));
  const edition = refreshCoachingMemoryEvidence(previous, capture(), now, ownersWithNames);
  expect(edition.meetings).toEqual(previous.meetings);
  expect(edition.coaching.fetchedAt).toBe(checkedAt);
  expect(edition.coaching.candidates.map((row) => row.date)).toEqual(["2026-10-08", "2026-10-08"]);
  expect(edition.coaching.memoryCapture?.documents).toBe(2);
  expect(edition.coaching.memoryCapture?.inventoryHash).toMatch(/^[a-f0-9]{64}$/);
  expect(edition.coaching.candidates[0]!.categoryKey).toBe("dolor");
  expect(edition.coaching.candidates[0]).not.toHaveProperty("meetingType");
  expect(edition.coaching.candidates[0]).not.toHaveProperty("score");
  expect(edition.coaching.candidates[0]).not.toHaveProperty("text");
});
test("a fresh Memory read does not clear a native Diio classification conflict", () => {
  const previous = baseline();
  previous.meetings.events[0]!.nativeEvidence = {
    checkedAt: previous.meetings.fetchedAt,
    analysisId,
    transcriptId: analysisId,
    playbookId: analysisId,
    playbookName: "Coordinación Interna",
    playbookVersion: 1,
    qualification: "classification_conflict",
    association: "historical_verified",
  };
  const matched = owners.map((owner) => ({ ...owner, name: "Gonza" }));
  const edition = refreshCoachingMemoryEvidence(previous, capture(), now, matched);
  const validation = reconcileCoachingEvents(
    edition.coaching.candidates,
    edition.meetings,
    matched,
    new Map([["dolor", "Dolor"]]),
  );
  expect(validation.rows).toHaveLength(0);
  expect(
    validation.pending.find((row) => row.eventKey === "coaching-improvement/" + id)?.reason,
  ).toContain("conflicto");
});
test("a removed old source or ambiguous native owner blocks replacement rather than silently deleting coaching", () => {
  const previous = baseline();
  previous.coaching.candidates[0]!.sourceDocument = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  const matched = owners.map((owner) => ({ ...owner, name: "Gonza" }));
  expect(() => refreshCoachingMemoryEvidence(previous, capture(), now, matched)).toThrow(
    "fuentes históricas",
  );
  expect(() =>
    refreshCoachingMemoryEvidence(baseline(), capture(), now, [
      ...matched,
      { ...matched[0]!, id: "999" },
    ]),
  ).toThrow("identidad");
  const quarantined = baseline();
  quarantined.coaching.quarantine = [{ sourceDocument: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', eventKey: 'coaching-improvement/' + id, reason: 'outside_commercial_pipeline', checkedAt: startedAt }];
  expect(() => refreshCoachingMemoryEvidence(quarantined, capture(), now, matched)).toThrow('fuentes históricas');
});
test("older or occupied source cuts require real recapture and cannot be renewed by publish time", () => {
  const matched = owners.map((owner) => ({ ...owner, name: "Gonza" })),
    previous = baseline();
  previous.coaching.fetchedAt = "2026-12-22T02:29:00Z";
  expect(() => refreshCoachingMemoryEvidence(previous, capture(), now, matched)).toThrow(
    "anterior",
  );
  const newer = baseline();
  newer.meetings.fetchedAt = "2026-12-22T02:29:00.000Z";
  newer.sourceAt = newer.meetings.fetchedAt;
  expect(() => refreshCoachingMemoryEvidence(newer, capture(), now, matched)).toThrow(
    "relee Memory",
  );
});
test("verified source metadata cannot be attached to another cut or incomplete candidate cohort", () => {
  const edition = refreshCoachingMemoryEvidence(
    baseline(),
    capture(),
    now,
    owners.map((owner) => ({ ...owner, name: "Gonza" })),
  );
  edition.coaching.memoryCapture!.checkedAt = "2026-12-22T02:27:00Z";
  expect(() => parseCommercialEvidence(edition)).toThrow();
});
test('the next full real capture retains a quarantined document identity without duplicating or deleting it', () => {
  const matched=owners.map(owner=>({...owner,name:'Gonza'}));
  const previous=refreshCoachingMemoryEvidence(baseline(),capture(),now,matched);
  const removed=previous.coaching.candidates.pop()!;
  previous.coaching.quarantine=[{sourceDocument:removed.sourceDocument!,eventKey:removed.eventKey,reason:'outside_commercial_pipeline',checkedAt}];
  const current=parseCommercialEvidence(previous), next=capture();
  next.startedAt='2026-12-22T02:30:00Z';next.checkedAt='2026-12-22T02:32:00Z';
  next.documents.forEach(row=>row.readAt='2026-12-22T02:31:00Z');
  const result=refreshCoachingMemoryEvidence(current,next,now,matched);
  expect(result.coaching.candidates).toHaveLength(2);
  expect(new Set(result.coaching.candidates.map(row=>row.sourceDocument)).size).toBe(2);
  expect(result.coaching.memoryCapture?.documents).toBe(2);
});
test("a capture begun before a concurrent coaching correction cannot replace the newer body even when it finishes later", () => {
  const previous = baseline();
  previous.coaching.fetchedAt = "2026-12-22T02:27:30.000Z";
  previous.sourceAt = previous.coaching.fetchedAt;
  previous.coaching.candidates[0]!.evidence = "Corrección concurrente verificada";
  expect(() =>
    refreshCoachingMemoryEvidence(
      previous,
      capture(),
      now,
      owners.map((owner) => ({ ...owner, name: "Gonza" })),
    ),
  ).toThrow("anterior");
  expect(previous.coaching.candidates[0]!.evidence).toBe("Corrección concurrente verificada");
});
test("native pipeline verification includes coaching-only deals as well as meeting coverage without duplicates", () => {
  const edition = baseline();
  const existing = edition.meetings.events.flatMap((event) => event.dealIds);
  edition.coaching.candidates[0]!.dealId = "999";
  const ids = coachingEditionDealIds(edition);
  expect(ids).toContain("999");
  expect(existing.every((id) => ids.includes(id))).toBe(true);
  expect(new Set(ids).size).toBe(ids.length);
});
