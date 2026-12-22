/** Existing connected Calendar → private edition bridge. Dry run unless --publish; never writes Calendar/CRM. */
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { PrivateMeetingStore } from "./diio/meetings";
import { refreshCalendarEvidence } from "../src/lib/commercial-calendar-capture";
import { gateway, COMMERCIAL_PIPELINE } from "../src/lib/hubspot.server";
const args = process.argv.slice(2),
  file = args.find((arg) => !arg.startsWith("--"));
if (!file) throw Error("Indica la captura privada de Calendar. Sin --publish sólo valida.");
const origin = process.env["SUPABASE_URL"],
  key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
if (!origin || !key) throw Error("Falta la configuración privada existente del Hub");
const store = new PrivateMeetingStore(origin, key),
  previous = await store.latest();
if (!previous) throw Error("No existe una edición verificada de reuniones");
const capture = JSON.parse(await readFile(file, "utf8")),
  edition = refreshCalendarEvidence(previous, capture, Date.now());
const ids = [
  ...new Set([
    ...edition.meetings.events.flatMap((event) => event.dealIds),
    ...(edition.meetings.coverage?.events.flatMap((event) => event.dealIds) ?? []),
  ]),
];
for (let i = 0; i < ids.length; i += 100) {
  const batch = ids.slice(i, i + 100),
    result = await gateway<{
      results: { id: string; properties: { pipeline?: string } }[];
      errors?: unknown[];
    }>("/crm/v3/objects/deals/batch/read", {
      method: "POST",
      body: JSON.stringify({ properties: ["pipeline"], inputs: batch.map((id) => ({ id })) }),
    });
  if (
    result.errors?.length ||
    result.results.length !== batch.length ||
    new Set(result.results.map((row) => row.id)).size !== batch.length ||
    result.results.some(
      (row) => !batch.includes(row.id) || row.properties.pipeline !== COMMERCIAL_PIPELINE,
    )
  )
    throw Error("Asociaciones comerciales cambiadas; conserva la edición previa");
}
if (args.includes("--publish")) {
  if (!(await store.claim()))
    throw Error("Hay un lector/publicador activo; conserva el pendiente y reintenta después");
  try {
    if ((await store.latest())?.sourceAt !== previous.sourceAt)
      throw Error("Cambió la edición; vuelve a validar sin sobrescribir");
    await store.insert(edition);
  } finally {
    await store.renew(true);
  }
}
console.log(
  JSON.stringify({
    mode: args.includes("--publish") ? "published" : "validated",
    sourceAt: edition.sourceAt,
    diioSourceAt: edition.meetings.fetchedAt,
    coachingSourceAt: edition.coaching.fetchedAt,
    calendarSourceAt: edition.meetings.coverage?.calendarCheckedAt,
    crmSourceAt: edition.meetings.coverage?.checkedAt,
    calendars: edition.meetings.coverage?.calendarCount,
    verified: edition.meetings.coverage?.events.filter(
      (e) => e.calendarState === "verified" || e.calendarState === "guest_copy",
    ).length,
    sha256: createHash("sha256").update(JSON.stringify(edition)).digest("hex"),
    readback: args.includes("--publish"),
  }),
);
