import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHAT_MAX_DURATION_SECONDS, chatRunLimits } from "../lib/agent/limits";
import { LongRunUnavailableError, cloudflareBackend, inlineBackend, selectLongRunBackend } from "../lib/agent/long-run";
import { SIGNATURE_HEADER, TIMESTAMP_HEADER, verifyRequest } from "../lib/agent/job-signing";
import { agentsRuntimeSecret, agentsRuntimeUrl } from "../lib/agent/runtime-config";

function withEnv(vars: Record<string, string | undefined>, fn: () => void) {
  const prev: Record<string, string | undefined> = {};
  for (const k of Object.keys(vars)) { prev[k] = process.env[k]; if (vars[k] === undefined) delete process.env[k]; else process.env[k] = vars[k]; }
  try { fn(); } finally { for (const k of Object.keys(prev)) { if (prev[k] === undefined) delete process.env[k]; else process.env[k] = prev[k]; } }
}

test("chat maxDuration matches vercel.json and the shared constant", () => {
  const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
  assert.equal(vercel.functions["app/api/chat/route.ts"].maxDuration, CHAT_MAX_DURATION_SECONDS);
  const route = readFileSync("app/api/chat/route.ts", "utf8");
  assert.match(route, new RegExp(`export const maxDuration = ${CHAT_MAX_DURATION_SECONDS};`));
  assert.match(route, /stopWhen: stopWhenAnswered\(runLimits\.maxSteps\)/);
  assert.doesNotMatch(route, /stepCountIs\(10\)/);
});

test("step and token caps: sane defaults, env overrides, clamped", () => {
  withEnv({ AGENT_MAX_STEPS: undefined, AGENT_MAX_OUTPUT_TOKENS: undefined, AGENT_MAX_STEPS_FREE: undefined }, () => {
    assert.deepEqual(chatRunLimits("paid"), { maxSteps: 25, maxOutputTokens: 4096 });
    assert.deepEqual(chatRunLimits("free"), { maxSteps: 10, maxOutputTokens: 4096 });
    assert.deepEqual(chatRunLimits("byok"), { maxSteps: 10, maxOutputTokens: 1800 });
  });
  withEnv({ AGENT_MAX_STEPS: "40", AGENT_MAX_OUTPUT_TOKENS: "999999", AGENT_MAX_STEPS_FREE: "nope" }, () => {
    assert.deepEqual(chatRunLimits("paid"), { maxSteps: 40, maxOutputTokens: 16000 });
    assert.equal(chatRunLimits("free").maxSteps, 10);
  });
  withEnv({ AGENT_MAX_STEPS: "0" }, () => assert.equal(chatRunLimits("paid").maxSteps, 1));
});

test("long-run backend defaults to inline and needs full config for Cloudflare", async () => {
  assert.equal(selectLongRunBackend({}).id, "inline");
  assert.equal(selectLongRunBackend({ LONG_RUN_BACKEND: "cloudflare", CF_AGENTS_URL: "https://x" }).id, "inline", "no secret, no remote backend");
  assert.equal(selectLongRunBackend({ LONG_RUN_BACKEND: "cloudflare", CF_AGENTS_URL: "https://x", CF_AGENTS_SECRET: "short" }).id, "inline", "a weak secret never enables the remote backend");
  assert.equal(selectLongRunBackend({ LONG_RUN_BACKEND: "cloudflare", CF_AGENTS_URL: "https://x", CF_AGENTS_SECRET: "s".repeat(32) }).id, "cloudflare-durable-object");
  assert.equal(inlineBackend.durable, false);
  await assert.rejects(inlineBackend.start({ userId: "u", agentKind: "press", input: { prompt: "x" }, idempotencyKey: "k" }), LongRunUnavailableError);
});

test("background jobs default to the same agents Worker URL and secret as the draft runs", () => {
  const SECRET = "t".repeat(32);
  // One URL + one secret (the draft-run settings) is enough for jobs.
  const one = selectLongRunBackend({ LONG_RUN_BACKEND: "cloudflare", CF_AGENTS_WORKER_URL: "https://artispreneur-agents.example.workers.dev", AGENTS_TICKET_SECRET: SECRET });
  assert.equal(one.id, "cloudflare-durable-object");
  // The jobs-only overrides still win when set.
  assert.equal(agentsRuntimeUrl({ CF_AGENTS_URL: "https://a", CF_AGENTS_WORKER_URL: "https://b" }), "https://a");
  assert.equal(agentsRuntimeSecret({ CF_AGENTS_SECRET: "x".repeat(32), AGENTS_TICKET_SECRET: SECRET }), "x".repeat(32));
  // Nothing set: nothing enabled.
  assert.equal(agentsRuntimeUrl({}), undefined);
  assert.equal(agentsRuntimeSecret({ AGENTS_TICKET_SECRET: "  " }), undefined);
  assert.equal(selectLongRunBackend({ CF_AGENTS_WORKER_URL: "https://b", AGENTS_TICKET_SECRET: SECRET }).id, "inline", "the backend flag is still required");
});

test("Cloudflare client speaks the documented HTTP contract, HMAC-signed", async () => {
  const SECRET = "s3cret-".padEnd(40, "x");
  const calls: { url: string; method?: string; headers: Record<string, string>; body: string }[] = [];
  const fakeFetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method, headers: init.headers as Record<string, string>, body: String(init.body ?? "") });
    if (init.method === "POST") return new Response(JSON.stringify({ jobId: "job-1" }), { status: 200 });
    if (init.method === "GET") return new Response(JSON.stringify({ jobId: "job-1", state: "running", updatedAt: "2026-11-13T22:00:00Z" }), { status: 200 });
    return new Response(null, { status: 204 });
  }) as unknown as typeof fetch;
  const be = cloudflareBackend({ baseUrl: "https://agents.example/", secret: SECRET, fetchImpl: fakeFetch });
  assert.deepEqual(await be.start({ userId: "u1", agentKind: "release", input: { prompt: "plan" }, idempotencyKey: "k1" }), { jobId: "job-1" });
  assert.equal((await be.status("job-1", "u1")).state, "running");
  await be.cancel("job-1", "u1");
  assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), [
    "POST https://agents.example/jobs",
    "GET https://agents.example/jobs/job-1?user=u1",
    "DELETE https://agents.example/jobs/job-1?user=u1",
  ]);
  for (const c of calls) {
    assert.equal(c.headers.Authorization, undefined, "no bearer secret on the wire");
    const u = new URL(c.url);
    const v = await verifyRequest(SECRET, { audience: "worker", method: c.method ?? "GET", path: u.pathname + u.search, body: c.body, timestamp: c.headers[TIMESTAMP_HEADER], signature: c.headers[SIGNATURE_HEADER] });
    assert.deepEqual(v, { ok: true }, `${c.method} ${c.url} is signed for the Worker`);
  }
  const failing = cloudflareBackend({ baseUrl: "https://a", secret: SECRET, fetchImpl: (async () => new Response("no", { status: 500 })) as unknown as typeof fetch });
  await assert.rejects(failing.status("j", "u"), /HTTP 500/);
});
