import test from "node:test";
import assert from "node:assert/strict";
import { artieJobId, canQueueArtie, enqueueArtieJob } from "../lib/artie/queue";
import { cloudflareBackend, type LongRunJob } from "../lib/agent/long-run";
import { jobIdFor } from "../cloudflare/src/jobs/validate";

const job: LongRunJob = { userId: "artist-one", idempotencyKey: "fixture-only", agentKind: "press", input: { prompt: "Draft a sample" } };
const allowed = { enabled: true, creditsEnabled: true, optedIn: true, keyKnownAbsent: true, tier: "all_access", durable: true, gateway: true };

test("paid queue fails closed unless each independent gate is satisfied", () => {
  assert.equal(canQueueArtie(allowed), true);
  for (const k of ["enabled", "creditsEnabled", "optedIn", "keyKnownAbsent", "durable", "gateway"] as const) {
    assert.equal(canQueueArtie({ ...allowed, [k]: false }), false, k);
  }
  for (const tier of ["free", undefined, "fake_paid_tier"]) assert.equal(canQueueArtie({ ...allowed, tier }), false);
});

test("queue status uses the real Worker job identity, scoped to the artist", async () => {
  const id = artieJobId(job.userId, job.idempotencyKey);
  assert.equal(id, await jobIdFor(job.userId, job.idempotencyKey));
  assert.notEqual(id, artieJobId("artist-two", job.idempotencyKey));
});

test("lost acknowledgement reconciles accepted job without starting a second job", async () => {
  const id = artieJobId(job.userId, job.idempotencyKey);
  const calls: string[] = [];
  const backend = cloudflareBackend({ baseUrl: "https://offline-fixture.example", secret: "fake-".padEnd(32, "x"), fetchImpl: async (url, init) => {
    calls.push(String(init?.method));
    if (init?.method === "POST") throw new Error("simulated lost response");
    assert.equal(new URL(String(url)).searchParams.get("user"), job.userId);
    return Response.json({ jobId: id, state: "succeeded", result: { text: "Sample result" } });
  } });
  assert.deepEqual(await enqueueArtieJob(backend, job), { state: "accepted", jobId: id });
  assert.deepEqual(calls, ["POST", "GET"]);
});

test("only definite rejection is refundable; raced 404 remains unconfirmed", async () => {
  for (const status of [400, 401, 413, 500]) {
    const methods: string[] = [];
    const backend = cloudflareBackend({ baseUrl: "https://offline-fixture.example", secret: "fake-".padEnd(32, "x"), fetchImpl: async (_url, init) => {
      methods.push(String(init?.method));
      return new Response(null, { status: init?.method === "POST" ? status : 404 });
    } });
    const result = await enqueueArtieJob(backend, job);
    assert.equal(result.state, status === 500 ? "unconfirmed" : "rejected");
    assert.deepEqual(methods, status === 500 ? ["POST", "GET"] : ["POST"]);
  }
});

test("chat adapter never starts a second request for an acknowledged or uncertain job", async () => {
  const { createArtispreneurAdapter } = await import("../lib/agent/adapter");
  const originalFetch = globalThis.fetch;
  try {
    for (const state of ["queued", "unconfirmed"]) {
      const calls: string[] = [];
      const id = artieJobId(job.userId, job.idempotencyKey);
      globalThis.fetch = async (url) => {
        calls.push(String(url));
        return Response.json({ job_id: id, state }, { status: 202 });
      };
      const adapter = createArtispreneurAdapter();
      const parts: unknown[] = [];
      for await (const chunk of adapter.run({
        messages: [{ role: "user", content: [{ type: "text", text: "Sample" }] }],
      } as unknown as Parameters<typeof adapter.run>[0]) as AsyncIterable<{ content: unknown[] }>) {
        parts.push(...chunk.content);
      }
      assert.deepEqual(calls, ["/api/artie/run"]);
      if (state === "queued") assert.match(JSON.stringify(parts), new RegExp(id));
      else assert.match(JSON.stringify(parts), /before retrying/);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("reconciliation refunds only confirmed absence from a deadline-aware Worker", async () => {
  const { reconcileArtieIntent } = await import("../lib/artie/reconcile");
  const now = Date.UTC(2026, 11, 10, 22, 45, 0);
  const row = { user_id: job.userId, job_id: artieJobId(job.userId, job.idempotencyKey), enqueue_by: new Date(now - 600_000).toISOString() };
  for (const [body, status, expected] of [
    [{ error: "not found" }, 404, "pending"],
    [{ artieEnqueueDeadlineEnforced: true }, 404, "refund"],
    [{}, 503, "pending"],
    [{ jobId: row.job_id, state: "queued" }, 200, "pending"],
    [{ jobId: row.job_id, state: "succeeded", result: { generationIds: ["fixture"], model: "fixture" } }, 200, "settle"],
  ] as const) {
    const worker = cloudflareBackend({ baseUrl: "https://fixture.example", secret: "fixture-".padEnd(32, "x"), fetchImpl: async () => Response.json(body, { status }) });
    assert.equal((await reconcileArtieIntent(worker, row, now)).state, expected);
    assert.equal((await reconcileArtieIntent(worker, { ...row, enqueue_by: new Date(now).toISOString() }, now)).state, "pending");
  }
});
