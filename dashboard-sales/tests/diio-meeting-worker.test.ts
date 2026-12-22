import { expect, test } from "bun:test";
import { PrivateMeetingStore, runMeetingCycle } from "../scripts/diio/meetings";
import {
  baseline,
  proof,
  id,
  now,
  scheduledAt,
  oldAt,
  window,
} from "./fixtures/commercial-meeting-evidence";
test("durable lease preserves a live holder, CAS rejects races, expired owner cannot overwrite its successor, opaque keys stay out of Bearer", async () => {
  const rows = new Map<string, any>(),
    methods: string[] = [];
  let clock = Date.parse(now);
  const request = async (input: any, options: any) => {
    methods.push(options.method);
    expect(options.headers.Authorization).toBeUndefined();
    expect(options.headers.apikey).toBe("sb_secret_test");
    expect(options.redirect).toBe("error");
    const query = new URL(String(input)).searchParams,
      key = query.get("key")?.slice(3),
      row = key ? rows.get(key) : null;
    if (options.method === "GET") return Response.json(row ? [structuredClone(row)] : []);
    const data = JSON.parse(options.body);
    if (options.method === "POST") {
      if (rows.has(data.key)) return new Response("", { status: 409 });
      rows.set(data.key, data);
      return Response.json([data]);
    }
    if (
      !row ||
      row.generated_at !== query.get("generated_at")?.slice(3) ||
      (query.has("payload->>holder") &&
        row.payload.holder !== query.get("payload->>holder")?.slice(3))
    )
      return Response.json([]);
    rows.set(key!, data);
    return Response.json([data]);
  };
  const first = new PrivateMeetingStore(
      "https://private.example/",
      "sb_secret_test",
      request as typeof fetch,
      () => clock,
    ),
    second = new PrivateMeetingStore(
      "https://private.example/",
      "sb_secret_test",
      request as typeof fetch,
      () => clock,
    );
  expect(await first.claim()).toBe(true);
  const original = structuredClone([...rows.values()][0]);
  expect(await second.claim()).toBe(false);
  expect([...rows.values()][0]).toEqual(original);
  clock += 300_001;
  expect(await second.claim()).toBe(true);
  await expect(first.renew()).rejects.toThrow("expired");
  await second.renew(true);
  expect(methods).not.toContain("DELETE");
});
function cycle() {
  let state: any = null,
    latest = baseline(),
    insertions: any[] = [];
  const store = {
    latest: async () => structuredClone(latest),
    state: async () => (state ? structuredClone(state) : null),
    checkpoint: async (value: any) => {
      state = structuredClone(value);
    },
    insert: async (value: any) => {
      insertions.push(value);
      latest = value;
    },
  };
  const read = async (path: string) =>
    path.startsWith("/v1/meetings?")
      ? { meetings: [{ id, scheduled_at: scheduledAt }], next_cursor: null }
      : path.includes("transcript_playbooks")
        ? {
            id: proof().analysis!.id,
            transcript_id: proof().transcriptId,
            status: "finished",
            playbook: proof().analysis!.playbook,
          }
        : {
            name: "Reunión",
            scheduled_at: scheduledAt,
            last_transcript_id: proof().transcriptId,
            analyzed_status: "finished",
            participants: [
              { role: "seller", email: "gcampos@adere.so", speak_time: 1 },
              { role: "customer", email: "client@example.com", speak_time: 1 },
            ],
          };
  return {
    store,
    read,
    insertions,
    getState: () => state,
    setLatest: (value: any) => {
      latest = value;
    },
  };
}
test("bounded source job checkpoints without publishing partial evidence and resumes exact IDs", async () => {
  const c = cycle(),
    options = {
      ...c,
      owners: async () => [{ id: "331766554", email: "gcampos@adere.so" }],
      verifyDeals: async (ids: string[]) => {
        expect(ids).toEqual(["123"]);
      },
      clock: () => Date.parse(now),
    };
  expect((await runMeetingCycle({ ...options, budgetMs: 0 })).state).toBe("pending");
  expect(c.insertions).toHaveLength(0);
  expect(c.getState().next).toBe(0);
  expect((await runMeetingCycle(options)).state).toBe("published");
  expect(c.insertions).toHaveLength(1);
  expect(c.insertions[0].coaching.fetchedAt).toBe(oldAt);
  expect(
    (
      await runMeetingCycle({
        ...options,
        read: async () => {
          throw Error("must not reread within daily interval");
        },
      })
    ).state,
  ).toBe("current");
});
test("failed native scope or changed CRM association preserves the previous edition and does not mark completion", async () => {
  const c = cycle(),
    options = {
      ...c,
      owners: async () => [{ id: "331766554", email: "gcampos@adere.so" }],
      verifyDeals: async () => {},
      clock: () => Date.parse(now),
    };
  await expect(
    runMeetingCycle({
      ...options,
      read: async () => {
        throw Error("Diio 401");
      },
    }),
  ).rejects.toThrow("401");
  expect(c.insertions).toHaveLength(0);
  await expect(
    runMeetingCycle({
      ...options,
      verifyDeals: async () => {
        throw Error("pipeline changed");
      },
    }),
  ).rejects.toThrow("pipeline");
  expect(c.insertions).toHaveLength(0);
  expect(c.getState().completedAt).toBeUndefined();
});
test("publication retry does not renew the native source cut", async () => {
  const c = cycle();
  let time = Date.parse(now),
    attempts = 0;
  const store = {
    ...c.store,
    insert: async (value: any) => {
      attempts++;
      if (attempts === 1) throw Error("unavailable");
      await c.store.insert(value);
    },
  };
  const options = {
    ...c,
    store,
    owners: async () => [{ id: "331766554", email: "gcampos@adere.so" }],
    verifyDeals: async () => {},
    clock: () => time,
  };
  await expect(runMeetingCycle(options)).rejects.toThrow("unavailable");
  time += 60_000;
  expect((await runMeetingCycle(options)).state).toBe("published");
  expect(c.insertions[0].meetings.fetchedAt).toBe(now);
});
test("a later Calendar/coaching cut restarts real reads instead of colliding forever at an occupied edition identity", async () => {
  const c = cycle(),
    newer = baseline();
  newer.coaching.fetchedAt = new Date(Date.parse(now) + 60_000).toISOString();
  newer.sourceAt = newer.coaching.fetchedAt;
  c.setLatest(newer);
  await c.store.checkpoint({
    schema: "diio-meeting-cycle/v1",
    startedAt: now,
    ...window,
    inventory: [{ id, scheduledAt }],
    proofs: [proof()],
    next: 1,
  });
  const options = {
    ...c,
    owners: async () => [{ id: "331766554", email: "gcampos@adere.so" }],
    verifyDeals: async () => {},
    clock: () => Date.parse(now) + 120_000,
  };
  expect((await runMeetingCycle(options)).state).toBe("source_cut_superseded");
  expect(c.insertions).toHaveLength(0);
  expect(c.getState().restartRequested).toBe(true);
  expect((await runMeetingCycle(options)).state).toBe("published");
  expect(c.insertions[0].meetings.fetchedAt).toBe(
    new Date(Date.parse(now) + 120_000).toISOString(),
  );
  expect(c.insertions[0].coaching.fetchedAt).toBe(newer.coaching.fetchedAt);
});
test("rescheduling during a source cycle discards its inventory and recovers on the next tick", async () => {
  const c = cycle(),
    moved = "2026-10-08T11:00:00-03:00",
    options = {
      ...c,
      owners: async () => [{ id: "331766554", email: "gcampos@adere.so" }],
      verifyDeals: async () => {},
      clock: () => Date.parse(now),
    };
  const changed = async (path: string) => {
    const result = await c.read(path);
    return path.startsWith("/v1/meetings/") ? { ...result, scheduled_at: moved } : result;
  };
  expect((await runMeetingCycle({ ...options, read: changed })).state).toBe("inventory_changed");
  expect(c.getState().restartRequested).toBe(true);
  expect(c.insertions).toHaveLength(0);
  const recovered = async (path: string) => {
    const result = await changed(path);
    return path.startsWith("/v1/meetings?")
      ? { meetings: [{ id, scheduled_at: moved }], next_cursor: null }
      : result;
  };
  expect((await runMeetingCycle({ ...options, read: recovered })).state).toBe("published");
  expect(c.insertions[0].meetings.events[0].startedAt).toBe(moved);
});
test("a newer native Diio edition also restarts an older completed checkpoint instead of waiting for expiry", async () => {
  const c = cycle(),
    newer = baseline();
  newer.meetings.fetchedAt = new Date(Date.parse(now) + 60_000).toISOString();
  newer.sourceAt = newer.meetings.fetchedAt;
  c.setLatest(newer);
  await c.store.checkpoint({
    schema: "diio-meeting-cycle/v1",
    startedAt: now,
    ...window,
    inventory: [{ id, scheduledAt }],
    proofs: [proof()],
    next: 1,
  });
  const options = {
    ...c,
    owners: async () => [{ id: "331766554", email: "gcampos@adere.so" }],
    verifyDeals: async () => {},
    clock: () => Date.parse(now) + 120_000,
  };
  expect((await runMeetingCycle(options)).state).toBe("source_cut_superseded");
  expect(c.insertions).toHaveLength(0);
  expect(c.getState().restartRequested).toBe(true);
  expect((await runMeetingCycle(options)).state).toBe("published");
});
test("cold backfill respects both the 250-detail cap and 220-second tick budget without publishing partial evidence", async () => {
  const entries = Array.from({ length: 251 }, (_, index) => ({
    id: `11111111-1111-4111-8111-${String(index + 1).padStart(12, "0")}`,
    scheduled_at: scheduledAt,
  }));
  const makeRead = (advance: () => void) => async (path: string) => {
    if (path.startsWith("/v1/meetings?")) {
      const start = Number(new URLSearchParams(path.split("?")[1]).get("cursor") || "0");
      return {
        meetings: entries.slice(start, start + 100),
        next_cursor: start + 100 < entries.length ? String(start + 100) : null,
      };
    }
    advance();
    if (path.startsWith("/v1/meetings/")) {
      const suffix = path.slice(-12);
      return {
        name: "Reunión",
        scheduled_at: scheduledAt,
        last_transcript_id: `22222222-2222-4222-8222-${suffix}`,
        analyzed_status: "finished",
        participants: [],
      };
    }
    const transcriptId = new URLSearchParams(path.split("?")[1]).get("transcript_id")!;
    return {
      id: `33333333-3333-4333-8333-${transcriptId.slice(-12)}`,
      transcript_id: transcriptId,
      status: "finished",
      playbook: proof().analysis!.playbook,
    };
  };
  const capped = cycle();
  const first = await runMeetingCycle({
    ...capped,
    read: makeRead(() => {}),
    owners: async () => [],
    verifyDeals: async () => {
      throw Error("partial cycle must not publish");
    },
    clock: () => Date.parse(now),
  });
  expect(first.state).toBe("pending");
  expect(capped.getState().next).toBe(250);
  expect(capped.insertions).toHaveLength(0);
  const bounded = cycle();
  let time = Date.parse(now);
  const second = await runMeetingCycle({
    ...bounded,
    read: makeRead(() => {
      time += 1000;
    }),
    owners: async () => [],
    verifyDeals: async () => {
      throw Error("partial cycle must not publish");
    },
    clock: () => time,
  });
  expect(second.state).toBe("pending");
  expect(bounded.getState().next).toBe(110);
  expect(time - Date.parse(now)).toBe(220_000);
  expect(bounded.insertions).toHaveLength(0);
});
