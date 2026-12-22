import { createHash } from "node:crypto";
import { z } from "zod";
import { parseCommercialEvidence, type CommercialEvidence } from "./commercial-evidence";
import { coachingCandidateFromMemory, type CoachingOwner } from "./coaching-evidence";

const stamp = z
  .string()
  .refine((value) => /(?:Z|[+-]\d\d:?\d\d)$/i.test(value) && Number.isFinite(Date.parse(value)));
const captureSchema = z.object({
  schema: z.literal("commercial-coaching-memory-capture/v1"),
  provider: z.literal("adereso-memory-mcp"),
  namespace: z.literal("adereso"),
  tag: z.literal("coaching-improvement"),
  pattern: z.literal("Coaching improvement opportunity event"),
  limit: z.literal(1000),
  startedAt: stamp,
  checkedAt: stamp,
  before: z.object({ stats: z.string(), listing: z.string() }),
  after: z.object({ stats: z.string(), listing: z.string() }),
  documents: z.array(
    z.object({ documentId: z.string().uuid(), readAt: stamp, text: z.string().min(1) }),
  ),
});
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export function coachingEditionDealIds(edition: CommercialEvidence) {
  return [
    ...new Set([
      ...edition.meetings.events.flatMap((event) => event.dealIds),
      ...(edition.meetings.coverage?.events.flatMap((event) => event.dealIds) ?? []),
      ...edition.coaching.candidates.map((candidate) => candidate.dealId),
    ]),
  ];
}
function inventory(stats: string, listing: string, limit: number) {
  const total = Number(stats.match(/^\*\*Total documents\*\*: (\d+)$/m)?.[1]);
  const namespace = stats.match(/^- \*\*namespace\*\*: adereso \((\d+)\)$/m)?.[1];
  const tag = stats.match(/^- \*\*tags\*\*:.*\bcoaching-improvement \((\d+)\)/m)?.[1];
  const reported = Number(listing.match(/^Found (\d+) match\(es\):/m)?.[1]);
  const ids = [...listing.matchAll(/\(doc: ([0-9a-f-]{36})\)/g)].map((match) => match[1]!);
  // The independent exact-tag census closes this literal enumeration; a search limit alone never does.
  if (
    !Number.isSafeInteger(total) ||
    total < 1 ||
    total >= limit ||
    Number(namespace) !== total ||
    Number(tag) !== total ||
    reported !== total ||
    ids.length !== total ||
    new Set(ids).size !== total
  )
    throw Error("Inventario Memory incompleto, limitado o no soportado");
  return ids;
}

export function validateCoachingMemoryCapture(input: unknown, now: number) {
  const capture = captureSchema.parse(input);
  const start = Date.parse(capture.startedAt),
    checked = Date.parse(capture.checkedAt);
  if (!Number.isFinite(now) || start > checked || checked > now)
    throw Error("Fecha de lectura Memory inválida");
  const before = inventory(capture.before.stats, capture.before.listing, capture.limit);
  const after = inventory(capture.after.stats, capture.after.listing, capture.limit);
  if (JSON.stringify(before) !== JSON.stringify(after))
    throw Error("El inventario Memory cambió durante la lectura");
  const documents = new Map(capture.documents.map((document) => [document.documentId, document]));
  if (
    documents.size !== capture.documents.length ||
    documents.size !== before.length ||
    before.some((id) => !documents.has(id))
  )
    throw Error("Faltan documentos Memory íntegros o hay identidades duplicadas");
  for (const document of documents.values()) {
    const read = Date.parse(document.readAt);
    const field = (label: string) =>
      document.text.match(new RegExp("^- \\*\\*" + label + "\\*\\*: ([^\\n]*)$", "m"))?.[1];
    const body = document.text.match(/^- \*\*Total lines\*\*: (\d+)\n\n([\s\S]*)$/m);
    const tags = field("Tags")
      ?.split(",")
      .map((value) => value.trim());
    if (
      read < start ||
      read > checked ||
      field("ID") !== document.documentId ||
      field("Namespace") !== "adereso" ||
      field("Type") !== "MemoryType.BUSINESS_KNOWLEDGE" ||
      !tags?.includes("coaching-improvement") ||
      !/^coaching-improvement\/[0-9a-f-]{36}$/.test(field("External ID") ?? "") ||
      !body ||
      Number(body[1]) !== body[2]!.split("\n").length ||
      body[2]!.split("\n")[0] !== capture.pattern
    )
      throw Error("Documento Memory parcial, fuera del alcance o sin contrato verificable");
  }
  return { capture, ids: before, documents: before.map((id) => documents.get(id)!) };
}

/** Replace only a fully read Memory cohort; never recreate the Diio, Calendar or CRM editions. */
export function refreshCoachingMemoryEvidence(
  previous: CommercialEvidence,
  input: unknown,
  now: number,
  owners: CoachingOwner[],
): CommercialEvidence {
  const { capture, ids, documents } = validateCoachingMemoryCapture(input, now);
  // An ID-only closing census cannot prove that an early-read body includes a concurrent correction.
  if (Date.parse(capture.startedAt) < Date.parse(previous.coaching.fetchedAt))
    throw Error("La lectura Memory es anterior al corte vigente");
  const present = new Set(ids);
  if (
    [...previous.coaching.candidates, ...(previous.coaching.quarantine ?? [])].some(
      (candidate) => candidate.sourceDocument && !present.has(candidate.sourceDocument),
    )
  )
    throw Error(
      "Faltan fuentes históricas de coaching; conserva la edición y concilia las eliminaciones",
    );
  const candidates = documents.map((document) => {
    const candidate = coachingCandidateFromMemory(document.documentId, document.text, owners);
    if (!candidate)
      throw Error("No se pudo vincular un evento Memory con su identidad de coaching y comercial");
    return candidate;
  });
  const edition = parseCommercialEvidence({
    ...previous,
    sourceAt: new Date(
      Math.max(
        Date.parse(previous.meetings.fetchedAt),
        Date.parse(previous.meetings.coverage?.calendarCheckedAt ?? "") || 0,
        Date.parse(capture.checkedAt),
      ),
    ).toISOString(),
    coaching: {
      fetchedAt: capture.checkedAt,
      candidates,
      rejectedDocuments: 0,
      memoryCapture: {
        schema: "coaching-memory-verification/v1",
        provider: capture.provider,
        method: "literal-tag-cardinality",
        startedAt: capture.startedAt,
        checkedAt: capture.checkedAt,
        documents: documents.length,
        inventoryHash: digest(ids),
        contentHash: digest(documents.map((document) => [document.documentId, document.text])),
      },
    },
  });
  if (
    edition.sourceAt === previous.sourceAt &&
    JSON.stringify(edition) !== JSON.stringify(previous)
  )
    throw Error(
      "Otro corte ya ocupa esa edición; relee Memory sin cambiar artificialmente la fecha",
    );
  return edition;
}
