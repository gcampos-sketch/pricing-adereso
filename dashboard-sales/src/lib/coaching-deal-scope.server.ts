import { parseCommercialEvidence, type CommercialEvidence } from "./commercial-evidence";
import type { CoachingQuarantinedSource } from "./coaching-evidence";

type NativeDeal = { id: string; archived: boolean; properties: { pipeline?: string | null } };
type ScopeReads = {
  batch(ids: string[]): Promise<unknown>;
  /** null means an exact native 404 only. Transport/auth failures must throw. */
  exact(id: string, archived: boolean): Promise<unknown | null>;
};
function nativeDeal(input: unknown, id: string): NativeDeal {
  const row = input as NativeDeal;
  if (
    !row ||
    row.id !== id ||
    typeof row.archived !== "boolean" ||
    !row.properties ||
    typeof row.properties !== "object" ||
    Array.isArray(row.properties) ||
    (row.properties.pipeline != null && typeof row.properties.pipeline !== "string")
  )
    throw Error("Identidad o esquema nativo del negocio no verificable");
  return row;
}

/** Quarantine only individually resolved coaching-only sources. Meeting and Calendar scope remains all-or-nothing. */
export async function scopeCoachingDealEvidence(
  edition: CommercialEvidence,
  reads: ScopeReads,
  commercialPipeline: string,
  now: () => number = Date.now,
): Promise<CommercialEvidence> {
  const required = [
    ...new Set([
      ...edition.meetings.events.flatMap((row) => row.dealIds),
      ...(edition.meetings.coverage?.events.flatMap((row) => row.dealIds) ?? []),
    ]),
  ];
  const verified = new Set(required);
  for (let offset = 0; offset < required.length; offset += 100) {
    const batch = required.slice(offset, offset + 100);
    const page = (await reads.batch(batch)) as {
      status?: string;
      results?: NativeDeal[];
      errors?: unknown[];
      numErrors?: number | null;
    };
    if (
      !page ||
      page.status !== "COMPLETE" ||
      page.errors?.length ||
      page.numErrors ||
      !Array.isArray(page.results) ||
      page.results.length !== batch.length ||
      new Set(page.results.map((row) => row.id)).size !== batch.length ||
      page.results.some(
        (row) =>
          !batch.includes(row.id) ||
          nativeDeal(row, row.id).archived ||
          row.properties.pipeline !== commercialPipeline,
      )
    )
      throw Error(
        "Asociaciones de reuniones/Calendar incompletas o fuera de Comercial; conserva la edición vigente",
      );
  }
  const extra = [...new Set(edition.coaching.candidates.map((row) => row.dealId))].filter(
    (id) => !verified.has(id),
  );
  const scope = new Map<
    string,
    { archived: boolean; reason?: CoachingQuarantinedSource["reason"] }
  >();
  for (let offset = 0; offset < extra.length; offset += 6) {
    const rows = await Promise.allSettled(
      extra.slice(offset, offset + 6).map(async (id) => {
        let raw = await reads.exact(id, false),
          archivedLookup = false;
        if (raw === null) {
          raw = await reads.exact(id, true);
          archivedLookup = true;
        }
        if (raw === null)
          return [id, { archived: false, reason: "native_deal_unavailable" as const }] as const;
        const row = nativeDeal(raw, id);
        if (row.archived !== archivedLookup)
          throw Error("El estado nativo cambió durante la lectura");
        const reason = !row.properties.pipeline
          ? ("native_scope_unverifiable" as const)
          : row.properties.pipeline !== commercialPipeline
            ? ("outside_commercial_pipeline" as const)
            : undefined;
        return [id, { archived: row.archived, ...(reason ? { reason } : {}) }] as const;
      }),
    );
    for (const row of rows) {
      if (row.status !== "fulfilled")
        throw Error("No se pudo verificar el ámbito de coaching; conserva la edición vigente");
      scope.set(row.value[0], row.value[1]);
    }
  }
  const checkedAt = new Date(now()).toISOString();
  if (Date.parse(checkedAt) < Date.parse(edition.coaching.fetchedAt))
    throw Error("Fecha de verificación de ámbito inválida");
  const blockedEvents = new Set(
    edition.coaching.candidates
      .filter((row) => scope.get(row.dealId)?.reason)
      .map((row) => row.eventKey),
  );
  const quarantine: CoachingQuarantinedSource[] = [];
  const candidates = edition.coaching.candidates.flatMap((row) => {
    const native = scope.get(row.dealId);
    const reason =
      native?.reason ?? (blockedEvents.has(row.eventKey) ? "event_scope_conflict" : undefined);
    if (reason) {
      if (!row.sourceDocument)
        throw Error("No se puede conservar la identidad de la fuente en cuarentena");
      quarantine.push({
        sourceDocument: row.sourceDocument,
        eventKey: row.eventKey,
        reason,
        checkedAt,
      });
      return [];
    }
    const {
      nativeDealArchived: _previousMarker,
      nativeDealCheckedAt: _previousRead,
      ...current
    } = row;
    return [
      {
        ...current,
        ...(native?.archived
          ? { nativeDealArchived: true as const, nativeDealCheckedAt: checkedAt }
          : {}),
      },
    ];
  });
  return parseCommercialEvidence({
    ...edition,
    coaching: { ...edition.coaching, candidates, quarantine },
  });
}
