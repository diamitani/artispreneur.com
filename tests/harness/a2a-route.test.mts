/**
 * End-to-end proof for the A2A gateway: a real JSON-RPC SendMessage goes
 * through lib/a2a (gateway + harness adapter) into the REAL harness routes
 * (reserve, execute, readback), entitlement, text worker and verification.
 * Only the edges are faked, exactly as in execute-route.test.mts: session,
 * Supabase (in-memory hub), rate limiter, cost log, the model call.
 *
 * Run: node --experimental-test-module-mocks --conditions=react-server \
 *        --import tsx --test tests/harness/a2a-route.test.mts
 */
import { test, mock, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { compileManifest } from "../../lib/rostr/pal";
import { applySkillContract, rostrSkill } from "../../lib/rostr/skills";
import type { RunRecord } from "../../lib/rostr/types";

const USER = "12345678-1234-4234-8234-123456789abc";
process.env.ARTISPRENEUR_HARNESS_ENABLED = "true";
process.env.AI_GATEWAY_API_KEY = "test-key";

// ---------------------------------------------------------------- fakes
type Tier = "free" | "all_access" | "label";
const db = {
  tier: "free" as Tier,
  previewsUsed: 0,
  runs: new Map<string, RunRecord & { previewConsumed?: string }>(),
  steps: [] as Array<{ runId: string; phase: string }>,
  ledger: [] as Array<Record<string, unknown>>,
  modelCalls: [] as Array<{ system: string; prompt: string }>,
  modelText: "",
  modelThrows: false,
  byok: false,
  modelStatus: 0,
};
beforeEach(() => {
  db.byok = false; db.modelStatus = 0;
  db.tier = "free"; db.previewsUsed = 0; db.runs.clear(); db.steps = []; db.ledger = [];
  db.modelCalls = []; db.modelText = ""; db.modelThrows = false;
});

/** Minimal PostgREST-ish client for the entitlement reads in lib/entitlements. */
function fakeSupabase() {
  const query = (table: string) => {
    const result = () => {
      if (table === "profiles") return { data: { user_id: USER, tier: db.tier, subscription_seats: 1 }, error: null };
      if (table === "service_previews") return { data: { used_count: db.previewsUsed }, error: null };
      return { data: [], error: null }; // purchases: none
    };
    const chain: Record<string, unknown> = {};
    for (const m of ["select", "eq", "limit"]) chain[m] = () => chain;
    chain.maybeSingle = async () => result();
    chain.then = (resolve: (v: unknown) => unknown) => resolve(result());
    return chain;
  };
  return { from: query };
}

const hub = {
  async createRun(_p: string, agentId: string, goal: string, skillName: string, manifest: any) {
    const id = randomUUID();
    const run = { id, projectId: "artispreneur", agentId, goal, skillName, status: "queued" as const,
      tasks: [{ id: randomUUID(), title: goal, npao: "priority" as const, status: "pending" as const, manifest }],
      steps: [], decisions: [], createdAt: new Date().toISOString() };
    db.runs.set(id, run);
    return structuredClone(run);
  },
  async getRun(_p: string, id: string) { return structuredClone(db.runs.get(id) ?? null); },
  async claimRun(_p: string, id: string) {
    const run = db.runs.get(id);
    if (!run || run.status !== "queued") return { state: "already_claimed" };
    run.status = "running";
    return { state: "claimed", record: structuredClone(run) };
  },
  async claimRunByok(p: string, id: string) { return hub.claimRun(p, id); },
  async settleRunByok(p: string, id: string, taskId: string, status: "done" | "failed", output: string, receipt: RunRecord["receipt"]) { return hub.settleRun(p, id, taskId, status, output, receipt); },
  async claimRunWithPreview(p: string, id: string, slug: string, quota: number) {
    if (db.previewsUsed >= quota) return { state: "preview_exhausted" };
    const claimed = await hub.claimRun(p, id);
    if (claimed.state !== "claimed") return claimed;
    db.previewsUsed += 1;
    db.runs.get(id)!.previewConsumed = slug;
    return claimed;
  },
  async settleRun(_p: string, id: string, taskId: string, status: "done" | "failed", output: string, receipt: RunRecord["receipt"]) {
    const run = db.runs.get(id);
    if (!run || run.status !== "running") return null;
    run.status = status;
    run.receipt = receipt;
    run.tasks = run.tasks.map((t) => (t.id === taskId ? { ...t, status, output } : t));
    if (status === "failed" && run.previewConsumed) db.previewsUsed -= 1;
    return structuredClone(run);
  },
  async checkpoint(_p: string, runId: string, phase: string) { db.steps.push({ runId, phase }); },
  async recordUsage(_p: string, row: Record<string, unknown>) { db.ledger.push(row); },
  async listCheckpoints() { return []; },
};

mock.module("../../lib/ai/user-key.ts", { namedExports: { getUserKey: async () => db.byok ? { provider: "google", key: "not-a-real-key" } : null } });
mock.module("@ai-sdk/google", { namedExports: { createGoogleGenerativeAI: () => () => ({ model: "google-byok" }) } });
mock.module("../../lib/supabase/server.ts", { namedExports: {
  getRequestUser: async () => ({ id: USER }),
  createServiceClient: () => fakeSupabase(),
} });
mock.module("../../lib/rostr/jev.ts", { namedExports: {
  // Jev is an evaluation signal, not auth: select exactly what the caller asked for.
  routeWithJev: async (_goal: string, requested?: string) => ({ status: "selected", skill: rostrSkill(requested!)!, model: "deterministic" }),
  routeDeterministic: (_goal: string, requested?: string) => rostrSkill(requested!) ?? null,
} });
mock.module("../../lib/rostr/hub.ts", { namedExports: { hubForUser: () => hub } });
mock.module("../../lib/rate-limit.ts", { namedExports: {
  checkEndpointRateLimit: async () => ({ allowed: true, retryAfterSeconds: 0, window: "minute" }),
} });
mock.module("../../lib/cost.ts", { namedExports: { logRun: async () => undefined } });
mock.module("@ai-sdk/gateway", { namedExports: {
  createGateway: () => (model: string) => ({ model }),
} });
mock.module("ai", { namedExports: {
  generateText: async ({ system, prompt }: { system: string; prompt: string }) => {
    db.modelCalls.push({ system, prompt });
    if (db.modelThrows) throw Object.assign(new Error("never-expose-this-provider-error"), { statusCode: db.modelStatus });
    return { text: db.modelText, usage: { inputTokens: 700, outputTokens: 300 } };
  },
} });


const { handleA2A } = await import("../../lib/a2a/gateway.ts");
const { appHarness } = await import("../../lib/a2a/harness-adapter.ts");
const { a2aAgent } = await import("../../lib/a2a/registry.ts");

const ORIGIN = "https://www.artispreneur.com";
const agent = a2aAgent("content-producer")!;
const GOAL = "Announce my single Night Drive, out Friday. I'm Maya Reyes, an Atlanta neo-soul singer.";
const DRAFT = "## Post 1\nNight Drive is out Friday.\n\n## Facts to confirm\n- Exact release time.";

function call(method: string, params: unknown, auth = true) {
  const req = new Request(`${ORIGIN}/a2a/agents/content-producer`, {
    method: "POST",
    headers: { "content-type": "application/json", "a2a-version": "1.0", authorization: "Bearer test-token" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  return handleA2A(req, { origin: ORIGIN, agent, harness: appHarness(ORIGIN, "Bearer test-token"), authenticate: async () => (auth ? { id: USER } : null) });
}
const msg = (skill = "generate-social-media-content") => ({ message: { messageId: "m1", role: "ROLE_USER", parts: [{ text: GOAL }], metadata: { skill } } });

test("SendMessage runs the real harness: draft artifact, receipt says unreviewed, run is the artist's", async () => {
  db.modelText = DRAFT;
  const res = await call("SendMessage", msg());
  assert.equal(res.status, 200);
  const { result } = await res.json() as any;
  const task = result.task;
  assert.equal(task.status.state, "TASK_STATE_COMPLETED");
  assert.equal(task.artifacts[0].parts[0].text, DRAFT);
  assert.deepEqual(task.artifacts[1].parts[0].data.unverified, ["Artist reviews and approves the draft before using it"]);
  assert.equal(task.artifacts[1].parts[0].data.complete, false);
  assert.equal(task.metadata.humanReview, "required");
  // Real harness behavior: stored once, metered once, goal reached the model unchanged.
  assert.equal(db.runs.get(task.id)!.status, "done");
  assert.equal(db.ledger.length, 1);
  assert.equal(db.modelCalls.at(-1)!.prompt, GOAL);
  // GetTask returns the same task.
  const got = await (await call("GetTask", { id: task.id })).json() as any;
  assert.equal(got.result.task.id, task.id);
  assert.equal(got.result.task.artifacts[0].parts[0].text, DRAFT);
});

test("a task id from another agent's skill is not visible through this agent", async () => {
  db.modelText = DRAFT;
  const other = randomUUID();
  db.runs.set(other, { id: other, projectId: "artispreneur", agentId: "artispreneur-master", goal: GOAL, skillName: "create-an-artist-bio",
    status: "done", tasks: [{ id: randomUUID(), title: GOAL, npao: "priority", status: "done", output: DRAFT }], steps: [], decisions: [], createdAt: new Date().toISOString() });
  const res = await (await call("GetTask", { id: other })).json() as any;
  assert.equal(res.error.code, -32001);
});

test("unpaid skill: refused as an agent message, no model call, no run executed", async () => {
  const products = await import("../../lib/products");
  const product = products.getProduct("generate-social-media-content")!;
  const original = product.amountCents;
  product.amountCents = 1200;
  db.previewsUsed = products.DEFAULT_PREVIEW_QUOTA;
  try {
    const res = await (await call("SendMessage", msg())).json() as any;
    assert.equal(res.result.message.metadata.reason, "skill_not_entitled");
    assert.equal(res.result.task, undefined);
    assert.equal(db.modelCalls.length, 0);
    assert.equal(db.ledger.length, 0);
  } finally { product.amountCents = original; }
});

test("a model failure is a JSON-RPC error with no draft and no provider text", async () => {
  db.modelThrows = true;
  const res = await call("SendMessage", msg());
  const body = await res.json() as any;
  // The harness answers 503 worker_failed: the gateway reports a JSON-RPC error, never a draft.
  assert.ok(body.error, JSON.stringify(body));
  assert.equal(body.result, undefined);
  assert.equal(body.error.message.includes("never-expose-this-provider-error"), false);
});

test("no token: 401 and the harness is untouched", async () => {
  const res = await call("SendMessage", msg(), false);
  assert.equal(res.status, 401);
  assert.equal(db.runs.size, 0);
});
