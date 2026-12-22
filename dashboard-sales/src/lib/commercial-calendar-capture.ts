/** Calendar is scheduling evidence only. Connected-source captures never carry OAuth credentials. */
import { z } from "zod";
import { buildMeetingCoverage, type RegistryRecord } from "./meeting-coverage";
import { parseCommercialEvidence, type CommercialEvidence } from "./commercial-evidence";
const stamp = z
  .string()
  .refine((value) => /(?:Z|[+-]\d\d:?\d\d)$/i.test(value) && Number.isFinite(Date.parse(value)));
const captureSchema = z
  .object({
    schema: z.literal("commercial-calendar-capture/v1"),
    provider: z.literal("google-calendar-mcp"),
    checkedAt: stamp,
    start: stamp,
    end: stamp,
    calendars: z
      .array(
        z.object({
          id: z.string().email(),
          complete: z.literal(true),
          pages: z.array(z.object({ count: z.number().int().min(0), hasNext: z.boolean() })).min(1),
          events: z.array(
            z.object({
              id: z.string().min(1),
              name: z.string(),
              status: z.string(),
              start: stamp,
              end: stamp,
              url: z.string().url(),
              organizer: z.string().nullable().optional(),
            }),
          ),
          // All-day entries have no exact meeting instant and are counted but omitted from comparisons.
          allDayCount: z.number().int().nonnegative(),
        }),
      )
      .min(1),
  })
  .superRefine((capture, context) => {
    if (Date.parse(capture.start) >= Date.parse(capture.end))
      context.addIssue({ code: "custom", message: "Ventana de calendario inválida" });
    if (
      new Set(capture.calendars.map((cal) => cal.id.toLowerCase())).size !==
      capture.calendars.length
    )
      context.addIssue({ code: "custom", message: "Agenda duplicada" });
    for (const cal of capture.calendars) {
      if (
        cal.pages.at(-1)?.hasNext !== false ||
        cal.pages.slice(0, -1).some((page) => !page.hasNext) ||
        cal.pages.reduce((sum, page) => sum + page.count, 0) !==
          cal.events.length + cal.allDayCount ||
        new Set(cal.events.map((e) => e.id)).size !== cal.events.length
      )
        context.addIssue({
          code: "custom",
          message: "Paginación de calendario incompleta o cambiante",
        });
    }
  });
export const parseCalendarCapture = (input: unknown) => captureSchema.parse(input);
export function refreshCalendarEvidence(
  previous: CommercialEvidence,
  input: unknown,
  now: number,
): CommercialEvidence {
  const capture = parseCalendarCapture(input),
    coverage = previous.meetings.coverage;
  if (!coverage) throw Error("Falta la edición verificada del registro CRM");
  if (
    Date.parse(capture.checkedAt) > now ||
    Date.parse(capture.checkedAt) < Date.parse(coverage.calendarCheckedAt ?? coverage.checkedAt)
  )
    throw Error("El corte Calendar es anterior o futuro");
  const records: RegistryRecord[] = coverage.events.map((event) => {
    const id = /^hubspot:(\d+)$/.exec(event.id)?.[1];
    if (!id) throw Error("La actividad no tiene identidad CRM exacta");
    return {
      hubspotMeetingId: id,
      name: event.name ?? "",
      startedAt: event.startedAt,
      outcome: event.outcome,
      dealIds: [...event.dealIds],
      ownerId: event.activityOwnerId,
      ownerName: event.activityOwnerName,
      externalUrl: event.calendarReference?.url ?? null,
      recordingUrl: event.diioUrl ?? null,
      body: event.diioIds
        .map((id) => `<a href="https://adereso.diio.com/meetings/${id}">Diio</a>`)
        .join(""),
    };
  });
  const updated = buildMeetingCoverage(
    records,
    {
      ...capture,
      complete: true,
      calendars: capture.calendars.map((cal) => ({
        ...cal,
        events: cal.events.map((event) => ({ ...event, organizer: event.organizer ?? null })),
      })),
    },
    previous.meetings,
    coverage,
  );
  // These describe the original CRM inventory, not the smaller normalized report or today's read.
  updated.globalRecords = coverage.globalRecords;
  updated.withoutCommercialDeal = coverage.withoutCommercialDeal;
  const edition = parseCommercialEvidence({
    ...previous,
    sourceAt: new Date(
      Math.max(
        Date.parse(previous.meetings.fetchedAt),
        Date.parse(previous.coaching.fetchedAt),
        Date.parse(capture.checkedAt),
      ),
    ).toISOString(),
    meetings: { ...previous.meetings, coverage: updated },
  });
  if (
    edition.sourceAt === previous.sourceAt &&
    JSON.stringify(edition) !== JSON.stringify(previous)
  )
    throw Error(
      "Otro corte ya ocupa esa fecha de edición; relee Calendar y conserva su nueva fecha real",
    );
  return edition;
}
