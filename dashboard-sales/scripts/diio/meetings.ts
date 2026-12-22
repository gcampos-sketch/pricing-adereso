/** Private source job, called serially by the existing Diio worker; no API route or CRM writes. */
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import {
  EVIDENCE_PREFIX,
  parseCommercialEvidence,
  assertEvidenceCutsPreserved,
  type CommercialEvidence,
} from "../../src/lib/commercial-evidence";
import {
  readMeetingInventory,
  readNativeMeeting,
  refreshedMeetingEdition,
  type NativeMeetingProof,
  type NativeMeetingReference,
  type NativeRead,
} from "../../src/lib/diio-meeting-source";

const PREFIX = "commercial-meeting-sync/v1/",
  LEASE = PREFIX + "lease",
  STATE = PREFIX + "state";
type Row = { key: string; payload: any; generated_at: string };
type State = {
  schema: "diio-meeting-cycle/v1";
  startedAt: string;
  completedAt?: string;
  restartRequested?: boolean;
  start: string;
  end: string;
  inventory: NativeMeetingReference[];
  proofs: NativeMeetingProof[];
  next: number;
};
/** Uses the existing service-only cache. Lease CAS never clears or steals a live lease. */
export class PrivateMeetingStore {
  private lease: Row | null = null;
  private readonly holder = randomUUID();
  constructor(
    private origin: string,
    private key: string,
    private request: typeof fetch = fetch,
    private clock: () => number = Date.now,
  ) {
    const url = new URL(origin);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== "/"
    )
      throw Error("Meeting storage configuration");
  }
  private async call(method: string, query: Record<string, string>, body?: unknown) {
    const result = await this.request(
      `${this.origin.replace(/\/$/, "")}/rest/v1/report_cache?${new URLSearchParams(query)}`,
      {
        method,
        redirect: "error",
        signal: AbortSignal.timeout(20_000),
        headers: {
          apikey: this.key,
          ...(/^(sb_secret_|sb_publishable_)/.test(this.key)
            ? {}
            : { Authorization: `Bearer ${this.key}` }),
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      },
    );
    if (result.status === 409 && method === "POST") return null;
    if (!result.ok) throw Error(`Meeting storage ${result.status}`);
    const data = await result.json();
    if (!Array.isArray(data)) throw Error("Meeting storage schema");
    return data as Row[];
  }
  async get(key: string) {
    const rows = await this.call("GET", {
      select: "key,payload,generated_at",
      key: `eq.${key}`,
      limit: "2",
    });
    if (!rows || rows.length > 1) throw Error("Meeting storage identity");
    return rows[0] ?? null;
  }
  async latest(): Promise<CommercialEvidence | null> {
    const rows = await this.call("GET", {
      select: "key,payload,generated_at",
      key: `like.${EVIDENCE_PREFIX}*`,
      order: "key.desc",
      limit: "1",
    });
    const row = rows?.[0];
    if (!row) return null;
    const edition = parseCommercialEvidence(row.payload);
    if (row.key !== EVIDENCE_PREFIX + edition.sourceAt) throw Error("Meeting edition identity");
    return edition;
  }
  async claim() {
    const before = await this.get(LEASE),
      now = this.clock();
    if (
      before &&
      (!Number.isFinite(Date.parse(before.payload?.expiresAt)) ||
        Date.parse(before.payload.expiresAt) > now)
    )
      return false;
    const generated_at = new Date(
      Math.max(now, Date.parse(before?.generated_at ?? "") + 1 || 0),
    ).toISOString();
    const row = {
      key: LEASE,
      payload: { holder: this.holder, expiresAt: new Date(now + 300_000).toISOString() },
      generated_at,
      build_ms: 0,
    };
    const result = before
      ? await this.call(
          "PATCH",
          { key: `eq.${LEASE}`, generated_at: `eq.${before.generated_at}` },
          row,
        )
      : await this.call("POST", {}, row);
    if (result?.length !== 1 || result[0]?.payload?.holder !== this.holder) return false;
    this.lease = result[0]!;
    return true;
  }
  async renew(release = false) {
    if (!this.lease || Date.parse(this.lease.payload.expiresAt) <= this.clock())
      throw Error("Meeting lease expired");
    const now = this.clock(),
      generated_at = new Date(Math.max(now, Date.parse(this.lease.generated_at) + 1)).toISOString();
    const next = {
      ...this.lease,
      generated_at,
      payload: {
        holder: this.holder,
        expiresAt: new Date(now + (release ? 0 : 300_000)).toISOString(),
      },
    };
    const result = await this.call(
      "PATCH",
      {
        key: `eq.${LEASE}`,
        generated_at: `eq.${this.lease.generated_at}`,
        "payload->>holder": `eq.${this.holder}`,
      },
      next,
    );
    if (result?.length !== 1 || result[0]?.payload?.holder !== this.holder)
      throw Error("Meeting lease changed");
    this.lease = release ? null : result[0]!;
  }
  async state(): Promise<State | null> {
    const row = await this.get(STATE);
    if (!row) return null;
    const state = row.payload;
    if (
      state?.schema !== "diio-meeting-cycle/v1" ||
      !Array.isArray(state.inventory) ||
      !Array.isArray(state.proofs) ||
      state.next !== state.proofs.length ||
      state.next > state.inventory.length
    )
      throw Error("Meeting checkpoint schema");
    return state;
  }
  async checkpoint(state: State) {
    await this.renew();
    const current = await this.get(STATE),
      row = {
        key: STATE,
        payload: state,
        generated_at: new Date(this.clock()).toISOString(),
        build_ms: 0,
      };
    const saved = current
      ? await this.call(
          "PATCH",
          { key: `eq.${STATE}`, generated_at: `eq.${current.generated_at}` },
          row,
        )
      : await this.call("POST", {}, row);
    if (saved?.length !== 1 || !isDeepStrictEqual(saved[0]?.payload, state))
      throw Error("Meeting checkpoint changed");
  }
  async insert(edition: CommercialEvidence) {
    await this.renew();
    assertEvidenceCutsPreserved(await this.latest(), edition);
    const key = EVIDENCE_PREFIX + edition.sourceAt;
    await this.call(
      "POST",
      {},
      { key, payload: edition, generated_at: edition.sourceAt, build_ms: 0 },
    );
    const saved = await this.get(key);
    if (
      !saved ||
      JSON.stringify(parseCommercialEvidence(saved.payload)) !== JSON.stringify(edition)
    )
      throw Error("Meeting edition readback");
  }
}

export function commercialQuarter(now: number) {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Coyhaique",
    year: "numeric",
    month: "2-digit",
  }).format(new Date(now));
  const [year, month] = day.split("-").map(Number),
    quarter = Math.floor((month! - 1) / 3);
  return {
    start: new Date(Date.UTC(year!, quarter * 3, 1, 3)).toISOString(),
    end: new Date(Date.UTC(year!, quarter * 3 + 3, 1, 3)).toISOString(),
  };
}
type Dependencies = {
  store: Pick<PrivateMeetingStore, "latest" | "state" | "checkpoint" | "insert">;
  read: NativeRead;
  owners: () => Promise<any[]>;
  verifyDeals: (ids: string[]) => Promise<void>;
  clock?: () => number;
  budgetMs?: number;
};
/** One complete inventory per day; bounded resumable detail reads preserve the previous edition on failure. */
export async function runMeetingCycle({
  store,
  read,
  owners,
  verifyDeals,
  clock = Date.now,
  budgetMs = 220_000,
}: Dependencies) {
  const startTime = clock(),
    previous = await store.latest();
  if (!previous) return { state: "no_reviewed_baseline" };
  let state = await store.state();
  if (
    state?.restartRequested ||
    (state && !state.completedAt && clock() - Date.parse(state.startedAt) > 21_600_000)
  )
    state = null;
  if (state && state.start !== commercialQuarter(clock()).start) state = null;
  if (state?.completedAt && clock() - Date.parse(state.completedAt) < 86_400_000)
    return {
      state: "current",
      nextCheckAt: Math.min(Date.parse(state.completedAt) + 86_400_000, Date.parse(state.end)),
    };
  if (!state || state.completedAt) {
    const window = commercialQuarter(clock()),
      recovery = new Set(previous.coaching.candidates.map((c) => c.meetingId));
    const inventory = (await readMeetingInventory(read)).filter(
      (row) =>
        (Date.parse(row.scheduledAt) >= Date.parse(window.start) &&
          Date.parse(row.scheduledAt) < Math.min(Date.parse(window.end), clock())) ||
        recovery.has(row.id),
    );
    state = {
      schema: "diio-meeting-cycle/v1",
      startedAt: new Date(clock()).toISOString(),
      ...window,
      inventory,
      proofs: [],
      next: 0,
    };
    await store.checkpoint(state);
  }
  let processed = 0;
  while (state.next < state.inventory.length && processed < 250 && clock() - startTime < budgetMs) {
    const row = state.inventory[state.next]!;
    try {
      state.proofs.push(await readNativeMeeting(read, row, new Date(clock()).toISOString()));
    } catch (error) {
      if (
        error instanceof Error &&
        ["Diio meeting detail changed", "Diio 404"].includes(error.message)
      ) {
        state.restartRequested = true;
        await store.checkpoint(state);
        return { state: "inventory_changed" };
      }
      throw error;
    }
    state.next++;
    processed++;
    if (processed % 10 === 0) await store.checkpoint(state);
  }
  await store.checkpoint(state);
  if (state.next < state.inventory.length)
    return { state: "pending", processed: state.next, total: state.inventory.length };
  const current = await store.latest();
  if (!current) throw Error("Meeting baseline disappeared");
  // Retrying a publication/checkpoint never renews evidence that was not read again.
  const sourceAt = new Date(
    Math.max(
      Date.parse(state.startedAt),
      ...state.proofs.map((proof) => Date.parse(proof.checkedAt)),
    ),
  ).toISOString();
  const edition = refreshedMeetingEdition(current, state.proofs, state, sourceAt, await owners());
  if (
    Date.parse(edition.sourceAt) <= Date.parse(current.sourceAt) &&
    JSON.stringify(edition) !== JSON.stringify(current)
  ) {
    state.restartRequested = true;
    await store.checkpoint(state);
    return { state: "source_cut_superseded" };
  }
  await verifyDeals([
    ...new Set([
      ...edition.meetings.events.flatMap((row) => row.dealIds),
      ...(edition.meetings.coverage?.events.flatMap((row) => row.dealIds) ?? []),
    ]),
  ]);
  const latest = await store.latest();
  if (latest?.sourceAt !== current.sourceAt) return { state: "baseline_changed" };
  await store.insert(edition);
  state.completedAt = new Date(clock()).toISOString();
  await store.checkpoint(state);
  return {
    state: "published",
    nextCheckAt: Math.min(clock() + 86_400_000, Date.parse(state.end)),
    sourceAt,
    refreshed: state.proofs.length,
    meetings: edition.meetings.events.length,
    coachingSourceAt: edition.coaching.fetchedAt,
    calendarSourceAt: edition.meetings.coverage?.calendarCheckedAt ?? null,
    crmSourceAt: edition.meetings.coverage?.checkedAt ?? null,
  };
}

/** No new token cache: every Diio GET reuses the authenticated worker callback supplied by sync.mjs. */
export async function syncMeetingEvidence(
  read: NativeRead,
  hs: (path: string, body?: unknown, method?: string) => Promise<any>,
  readOwners: (query: string) => Promise<any>,
  env = process.env,
) {
  const origin = env["SUPABASE_URL"],
    key = env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!origin || !key) return { state: "storage_not_configured" };
  const store = new PrivateMeetingStore(origin, key);
  if (!(await store.claim())) return { state: "busy" };
  try {
    const nativeRead: NativeRead = async (path) => {
      await new Promise((resolve) => setTimeout(resolve, 200));
      return read(path);
    };
    const result = await runMeetingCycle({
      store,
      read: nativeRead,
      owners: async () => {
        // Owners are a different native CRM endpoint; no client payload, writes or new credentials.
        const rows = [];
        let after = "";
        const seen = new Set<string>();
        do {
          const page = await readOwners(
            `?limit=500${after ? `&after=${encodeURIComponent(after)}` : ""}`,
          );
          if (!Array.isArray(page?.results)) throw Error("Meeting owner schema");
          rows.push(...page.results);
          after = page.paging?.next?.after ?? "";
          if (after && (seen.has(after) || seen.size >= 20))
            throw Error("Meeting owner pagination");
          seen.add(after);
        } while (after);
        return rows;
      },
      verifyDeals: async (ids) => {
        for (let i = 0; i < ids.length; i += 100) {
          const batch = ids.slice(i, i + 100),
            result = await hs("deals/batch/read", {
              properties: ["pipeline"],
              inputs: batch.map((id) => ({ id })),
            });
          if (
            result?.errors?.length ||
            !Array.isArray(result?.results) ||
            result.results.length !== batch.length ||
            result.results.some(
              (row: any) =>
                !batch.includes(String(row.id)) || row.properties?.pipeline !== "93085851",
            ) ||
            new Set(result.results.map((row: any) => row.id)).size !== batch.length
          )
            throw Error("Meeting deal association changed");
        }
      },
    });
    return result;
  } finally {
    await store.renew(true);
  }
}
