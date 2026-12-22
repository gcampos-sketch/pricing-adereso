/** Private connected Memory capture → coaching only. Dry run unless --publish. No Memory/CRM writes. */
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { PrivateMeetingStore } from "./diio/meetings";
import {
  coachingEditionDealIds,
  refreshCoachingMemoryEvidence,
} from "../src/lib/coaching-memory-capture.server";
import { reconcileCoachingEvents, type CoachingOwner } from "../src/lib/coaching-evidence";
import { gateway, COMMERCIAL_PIPELINE, getPropertyOptionLabels } from "../src/lib/hubspot.server";

const args = process.argv.slice(2),
  file = args.find((arg) => !arg.startsWith("--"));
if (!file) throw Error("Indica la captura privada íntegra de Memory. Sin --publish sólo valida.");
const origin = process.env["SUPABASE_URL"],
  key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
if (!origin || !key) throw Error("Falta la configuración privada existente del Hub");
const store = new PrivateMeetingStore(origin, key);
const capture = JSON.parse(await readFile(file, "utf8"));

async function readOwners(): Promise<CoachingOwner[]> {
  const owners = new Map<string, CoachingOwner>();
  // Recorded coaching may belong to an archived commercial owner. Resolve exact native IDs/emails, not current deal ownership.
  for (const archived of [false, true]) {
    let after = "";
    const seen = new Set<string>();
    do {
      const page = await gateway<{
        results: { id: string; email?: string; firstName?: string; lastName?: string }[];
        paging?: { next?: { after: string } };
      }>(
        "/crm/v3/owners?" +
          new URLSearchParams({
            limit: "100",
            archived: String(archived),
            ...(after ? { after } : {}),
          }),
      );
      if (!Array.isArray(page.results)) throw Error("Inventario de comerciales incompleto");
      for (const row of page.results) {
        if (!/^\d+$/.test(row.id)) throw Error("Identidad de comercial no verificable");
        const owner = {
          id: row.id,
          email: row.email?.trim().toLowerCase() || "",
          name: [row.firstName, row.lastName].filter(Boolean).join(" ") || row.id,
        };
        const previous = owners.get(row.id);
        if (previous && previous.email !== owner.email)
          throw Error("Cambió la identidad del comercial durante la lectura");
        owners.set(row.id, owner);
      }
      after = page.paging?.next?.after ?? "";
      if (after && (seen.has(after) || seen.size >= 20))
        throw Error("Paginación de comerciales incompleta");
      seen.add(after);
    } while (after);
  }
  return [...owners.values()];
}
async function verifyDeals(ids: string[]) {
  for (let offset = 0; offset < ids.length; offset += 100) {
    const batch = ids.slice(offset, offset + 100);
    const page = await gateway<{
      results: { id: string; properties: { pipeline?: string } }[];
      errors?: unknown[];
      numErrors?: number;
    }>("/crm/v3/objects/deals/batch/read", {
      method: "POST",
      body: JSON.stringify({ properties: ["pipeline"], inputs: batch.map((id) => ({ id })) }),
    });
    if (
      page.errors?.length ||
      page.numErrors ||
      !Array.isArray(page.results) ||
      page.results.length !== batch.length ||
      new Set(page.results.map((row) => row.id)).size !== batch.length ||
      page.results.some(
        (row) => !batch.includes(row.id) || row.properties.pipeline !== COMMERCIAL_PIPELINE,
      )
    )
      throw Error("Asociaciones comerciales cambiadas o incompletas; conserva la edición vigente");
  }
}
const [owners, labels] = await Promise.all([
  readOwners(),
  getPropertyOptionLabels("adobo_oportunidad_de_mejora"),
]);
const previous = await store.latest();
if (!previous) throw Error("No existe una edición verificada de reuniones");
let edition = refreshCoachingMemoryEvidence(previous, capture, Date.now(), owners);
await verifyDeals(coachingEditionDealIds(edition));
if (args.includes("--publish")) {
  // Deploy the updated reader first; the central publisher owns release and authenticated readback.
  if (!(await store.claim()))
    throw Error("Hay otro lector/publicador activo; conserva el pendiente");
  try {
    const current = await store.latest();
    if (!current) throw Error("Desapareció la edición vigente");
    edition = refreshCoachingMemoryEvidence(current, capture, Date.now(), owners);
    await verifyDeals(coachingEditionDealIds(edition));
    await store.insert(edition);
  } finally {
    await store.renew(true);
  }
}
const validation = reconcileCoachingEvents(
  edition.coaching.candidates,
  edition.meetings,
  owners,
  labels,
);
console.log(
  JSON.stringify({
    mode: args.includes("--publish") ? "published" : "validated",
    sourceAt: edition.sourceAt,
    coachingSourceAt: edition.coaching.fetchedAt,
    diioSourceAt: edition.meetings.fetchedAt,
    calendarSourceAt: edition.meetings.coverage?.calendarCheckedAt ?? null,
    crmSourceAt: edition.meetings.coverage?.checkedAt ?? null,
    documents: edition.coaching.memoryCapture?.documents,
    candidates: edition.coaching.candidates.length,
    verified: validation.rows.length,
    pending: validation.pending.length,
    partial: true,
    sha256: createHash("sha256").update(JSON.stringify(edition)).digest("hex"),
    readback: args.includes("--publish"),
  }),
);
