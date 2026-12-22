/** Whitelisted private edition: no transcripts, raw Memory documents or unassociated calendars. */
import { z } from "zod";
import type { CoachingCandidate, CoachingQuarantinedSource } from "./coaching-evidence";
import type { MeetingReport } from "./meeting-metrics";
import { roleOwnerIds, type RoleFilter } from "./owner-roles";
export const EVIDENCE_PREFIX = "commercial-evidence/v1/";
const stamp = z.string().refine((value) => Number.isFinite(Date.parse(value)), "Fecha inválida");
const id = z.string().regex(/^\d+$/);
const count = z.number().int().nonnegative();
const company = z.object({
  id,
  name: z.string(),
  url: z.string().url(),
  holdingId: z.string().optional(),
  holdingName: z.string().optional(),
  ownerId: z.string().optional(),
});
const event = z.object({
  id: z.string(),
  date: stamp,
  type: z.enum(["A", "B", "C", "unknown"]),
  dealIds: z.array(id),
  name: z.string().optional(),
  startedAt: stamp.optional(),
  sourceCheckedAt: stamp.optional(),
  diioUrl: z.string().url().optional(),
  classification: z.string().optional(),
  companies: z.array(company).optional(),
  companyAttributionComplete: z.boolean().optional(),
  participants: z.array(z.object({ ownerId: id, name: z.string() })).optional(),
  nativeEvidence: z.object({
    checkedAt: stamp, analysisId: z.string().uuid(), transcriptId: z.string().uuid(),
    playbookId: z.string().uuid(), playbookName: z.string(), playbookVersion: z.number().int().positive(),
    qualification: z.enum(["verified", "classification_conflict"]), association: z.enum(["historical_verified", "unlinked"]),
    associationSourceAt: stamp.optional(),
  }).optional(),
});
const observation = z.object({
  id: z.string(),
  name: z.string(),
  status: z.string(),
  start: stamp,
  end: stamp,
  url: z.string(),
  calendarId: z.string(),
  organizer: z.string().nullable().optional(),
});
const registry = event
  .extend({
    hubspotUrl: z.string().url(),
    startedAt: stamp,
    outcome: z.string(),
    activityOwnerId: z.string(),
    activityOwnerName: z.string(),
    calendarReference: z.object({ calendarId: z.string(), url: z.string() }).optional(),
    diioIds: z.array(z.string()),
    diioState: z.enum(["verified", "different_date", "ambiguous", "not_verified"]),
    calendarState: z.enum([
      "verified",
      "guest_copy",
      "different_date",
      "cancelled",
      "missing_id",
      "not_found",
      "outside_coverage",
      "calendar_not_covered",
      "ambiguous",
    ]),
    calendars: z.array(observation),
  })
  .refine((row) => row.dealIds.length > 0, "Actividad sin deal comercial");
const meetings = z.object({
  fetchedAt: stamp,
  events: z.array(event.extend({ id: z.string().uuid() })),
  candidateDeals: count,
  scannedDeals: count,
  unresolved: count,
  conflicts: count,
  complete: z.literal(false),
  nativeSync: z.object({ checkedAt: stamp, start: stamp, end: stamp, refreshed: count, complete: z.boolean(), retainedHistorical: count.optional(), unlistedInWindow: count.optional() }).optional(),
  source: z.literal("diio-hubspot"),
  classificationAuthority: z.literal("diio"),
  participationAuthority: z.literal("diio-recording"),
  accountIdentityAuthority: z.literal("hubspot-id-holding").optional(),
  portfolio: z
    .object({ checkedAt: stamp, complete: z.boolean(), companies: z.array(company) })
    .optional(),
  validation: z.object({
    listed: count,
    linked: count,
    pending: count,
    classified: count,
    nativeCompleted: count,
    nativeMatched: count,
  }),
  coverage: z
    .object({
      checkedAt: stamp,
      start: stamp,
      end: stamp,
      complete: z.boolean(),
      calendarStart: stamp,
      calendarEnd: stamp,
      calendarComplete: z.boolean(),
      calendarCheckedAt: stamp.optional(),
      calendarCount: count,
      globalRecords: count,
      withoutCommercialDeal: count,
      events: z.array(registry),
    })
    .optional(),
});
const candidate = z
  .object({
    eventKey: z.string(),
    meetingId: z.string().uuid(),
    dealId: id,
    dealName: z.string(),
    ownerId: id,
    date: stamp.nullable(),
    stage: z.string(),
    categoryKey: z.string(),
    evidence: z.string().nullable(),
    sourceDocument: z.string().optional(),
    nativeDealArchived: z.literal(true).optional(),
    nativeDealCheckedAt: stamp.optional(),
    persisted: z.literal(false),
  })
  .refine(
    (row) => row.eventKey === `coaching-improvement/${row.meetingId}`,
    "Identidad de coaching inválida",
  ).refine(row => Boolean(row.nativeDealArchived) === Boolean(row.nativeDealCheckedAt), 'Estado archivado sin lectura nativa fechada');
export const commercialEvidenceSchema = z
  .object({
    schema: z.literal("commercial-evidence/v1"),
    sourceAt: stamp,
    meetings,
    coaching: z.object({
      fetchedAt: stamp,
      candidates: z.array(candidate),
      rejectedDocuments: count,
      quarantine: z.array(z.object({
        sourceDocument: z.string().uuid(),
        eventKey: z.string().regex(/^coaching-improvement\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i),
        reason: z.enum(['outside_commercial_pipeline', 'native_deal_unavailable', 'native_scope_unverifiable', 'event_scope_conflict']),
        checkedAt: stamp,
      }).strict()).optional(),
      memoryCapture: z
        .object({
          schema: z.literal("coaching-memory-verification/v1"),
          provider: z.literal("adereso-memory-mcp"),
          method: z.literal("literal-tag-cardinality"),
          startedAt: stamp,
          checkedAt: stamp,
          documents: count,
          inventoryHash: z.string().regex(/^[0-9a-f]{64}$/),
          contentHash: z.string().regex(/^[0-9a-f]{64}$/),
        })
        .optional(),
    }),
  })
  .superRefine((edition, ctx) => {
    const capture = edition.coaching.memoryCapture;
    const quarantine = edition.coaching.quarantine ?? [];
    const identities = [...edition.coaching.candidates.map(row => row.sourceDocument), ...quarantine.map(row => row.sourceDocument)];
    if ((quarantine.length && !capture) || (capture && (identities.some(id => !id) || new Set(identities).size !== identities.length)))
      ctx.addIssue({ code: 'custom', message: 'Las identidades Memory de candidatos y cuarentena no cierran' });
    if (
      capture &&
      (capture.checkedAt !== edition.coaching.fetchedAt ||
        Date.parse(capture.startedAt) > Date.parse(capture.checkedAt) ||
        capture.documents !== edition.coaching.candidates.length + quarantine.length ||
        edition.coaching.rejectedDocuments !== 0)
    )
      ctx.addIssue({
        code: "custom",
        message: "La verificación Memory no corresponde al corte completo de coaching",
      });
    if (
      Date.parse(edition.sourceAt) !==
      Math.max(Date.parse(edition.meetings.fetchedAt), Date.parse(edition.coaching.fetchedAt), Date.parse(edition.meetings.coverage?.calendarCheckedAt ?? "") || 0)
    )
      ctx.addIssue({
        code: "custom",
        message: "La fecha de edición debe corresponder a sus fuentes",
      });
    if (
      new Set(edition.meetings.events.map((row) => row.id)).size !== edition.meetings.events.length
    )
      ctx.addIssue({ code: "custom", message: "Reuniones duplicadas" });
  });
export type CommercialEvidence = {
  schema: "commercial-evidence/v1";
  sourceAt: string;
  meetings: MeetingReport;
  coaching: {
    fetchedAt: string;
    candidates: CoachingCandidate[];
    rejectedDocuments: number;
    quarantine?: CoachingQuarantinedSource[];
    memoryCapture?: {
      schema: "coaching-memory-verification/v1";
      provider: "adereso-memory-mcp";
      method: "literal-tag-cardinality";
      startedAt: string;
      checkedAt: string;
      documents: number;
      inventoryHash: string;
      contentHash: string;
    };
  };
};
/** JSON schemas strip unknown keys; the explicit type preserves exact optional-property semantics. */
export const parseCommercialEvidence = (value: unknown): CommercialEvidence =>
  commercialEvidenceSchema.parse(value) as CommercialEvidence;
/** A newer edition identity cannot hide a regression in another source's actual cut. */
export function assertEvidenceCutsPreserved(previous: CommercialEvidence | null, next: CommercialEvidence) {
  if (!previous) return;
  const cuts = (edition: CommercialEvidence) => [edition.meetings.fetchedAt, edition.coaching.fetchedAt, edition.meetings.coverage?.checkedAt, edition.meetings.coverage?.calendarCheckedAt];
  const before = cuts(previous), after = cuts(next);
  if (before.some((value,index)=>value && (!after[index] || Date.parse(after[index]!) < Date.parse(value)))) throw Error("Una fuente anterior no puede reemplazar el corte vigente; concilia las ediciones");
}
/** The shared edition is immutable. Role filtering never mutates it or uses deal ownership for attendance. */
export function scopeEvidenceMeetings(input: CommercialEvidence, role: RoleFilter): MeetingReport {
  const report = structuredClone(input.meetings) as MeetingReport;
  const allowed = roleOwnerIds(role);
  if (!allowed) return report;
  report.events = report.events.flatMap((row) => {
    const participants = row.participants?.filter((person) => allowed.has(person.ownerId)) ?? [];
    return participants.length ? [{ ...row, participants }] : [];
  });
  if (report.portfolio)
    report.portfolio.companies = report.portfolio.companies.filter((company) =>
      allowed.has(company.ownerId ?? ""),
    );
  if (report.coverage)
    report.coverage.events = report.coverage.events.filter((row) =>
      allowed.has(row.activityOwnerId),
    );
  return report;
}
