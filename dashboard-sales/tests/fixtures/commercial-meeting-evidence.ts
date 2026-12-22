import { parseCommercialEvidence } from "../../src/lib/commercial-evidence";
import type { NativeMeetingProof } from "../../src/lib/diio-meeting-source";
export const id = "11111111-1111-4111-8111-111111111111",
  transcript = "22222222-2222-4222-8222-222222222222",
  analysisId = "33333333-3333-4333-8333-333333333333";
export const oldAt = "2026-11-12T12:00:00.000Z",
  now = "2026-12-22T01:00:00.000Z",
  scheduledAt = "2026-10-08T10:00:00-03:00";
export const window = { start: "2026-10-01T03:00:00.000Z", end: "2027-01-01T03:00:00.000Z" };
export const owners = [{ id: "331766554", email: "gcampos@adere.so", firstName: "Gonzalo" }];
export function baseline() {
  return parseCommercialEvidence({
    schema: "commercial-evidence/v1",
    sourceAt: oldAt,
    meetings: {
      fetchedAt: oldAt,
      complete: false,
      source: "diio-hubspot",
      classificationAuthority: "diio",
      participationAuthority: "diio-recording",
      candidateDeals: 1,
      scannedDeals: 1,
      unresolved: 0,
      conflicts: 0,
      validation: {
        listed: 1,
        linked: 1,
        pending: 0,
        classified: 1,
        nativeCompleted: 1,
        nativeMatched: 1,
      },
      events: [
        {
          id,
          date: "2026-10-08",
          startedAt: scheduledAt,
          type: "A",
          dealIds: ["123"],
          participants: [{ ownerId: "331766554", name: "Gonzalo" }],
        },
      ],
    },
    coaching: {
      fetchedAt: oldAt,
      rejectedDocuments: 0,
      candidates: [
        {
          eventKey: `coaching-improvement/${id}`,
          meetingId: id,
          dealId: "123",
          dealName: "Cuenta",
          ownerId: "331766554",
          date: "2026-10-08",
          stage: "E1",
          categoryKey: "dolor",
          evidence: "Evidencia revisada",
          persisted: false,
        },
      ],
    },
  });
}
export function proof(): NativeMeetingProof {
  return {
    id,
    name: "Reunión",
    scheduledAt,
    checkedAt: now,
    transcriptId: transcript,
    analysis: {
      id: analysisId,
      transcriptId: transcript,
      status: "finished",
      playbook: { id: "563bd80e-dd02-11f1-aa03-06fffbd49021", name: "Descubrimiento", version: 4 },
    },
    externalSpeech: true,
    sellers: [{ email: "gcampos@adere.so", seconds: 20 }],
  };
}
