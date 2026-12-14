import test from "node:test";
import assert from "node:assert/strict";
import { verifyRequest, SIGNATURE_HEADER, TIMESTAMP_HEADER } from "../../../lib/agent/job-signing";
import { AppBridgeError, callAppTool, isAllowedAppOrigin, parseAllowedOrigins, postCallback } from "../../src/jobs/app-bridge";
import { AGENT_KINDS, fallbackSystemPrompt } from "../../src/jobs/souls";
import { jobIdFor, validateJob } from "../../src/jobs/validate";

const SECRET = "x".repeat(40);
const defaults = { model: "openai/gpt-4o-mini", maxSteps: 25, maxOutputTokens: 4096 };

test("the runtime ships the same seven team agent souls as the app", () => {
  assert.deepEqual([...AGENT_KINDS].sort(), ["booking", "business", "content", "main", "outreach", "press", "release"]);
  assert.match(fallbackSystemPrompt("press"), /Publicist/);
  assert.match(fallbackSystemPrompt("nope"), /Manager/, "unknown kinds fall back to the Manager soul");
});

test("validateJob: prompt-only jobs get the agent soul; full runs are checked", () => {
  const p = validateJob({ userId: "u1", agentKind: "release", idempotencyKey: "k", input: { prompt: "Plan my single" } }, defaults);
  assert.ok(p.ok);
  if (p.ok) {
    assert.match(p.job.run.system, /Release Manager/);
    assert.deepEqual(p.job.run.messages, [{ role: "user", content: "Plan my single" }]);
    assert.equal(p.job.run.tools.length, 0);
  }
  const full = validateJob({
    userId: "u1", agentKind: "press", idempotencyKey: "k2", input: { prompt: "x" },
    run: { system: "S", messages: [{ role: "assistant", content: "hi" }, { role: "user", content: "go" }], model: "anthropic/claude-sonnet-4.5", maxSteps: 999, maxOutputTokens: 1,
      tools: [{ name: "create_file", description: "d", parameters: { type: "object" }, runs: "worker" }], appBaseUrl: "https://www.artispreneur.com" },
    meta: { conversationId: "c1" },
  }, defaults);
  assert.ok(full.ok);
  if (full.ok) {
    assert.equal(full.job.run.maxSteps, 50, "clamped");
    assert.equal(full.job.run.maxOutputTokens, 256, "clamped");
    assert.equal(full.job.run.tools[0].runs, "app", "callers can't mark their tools as worker-native");
    assert.equal(full.job.meta.conversationId, "c1");
  }
  const bad = [
    {},
    { userId: "u 1", idempotencyKey: "k", input: { prompt: "x" } },
    { userId: "u1", idempotencyKey: "k", input: {} },
    { userId: "u1", agentKind: "ceo", idempotencyKey: "k", input: { prompt: "x" } },
    { userId: "u1", idempotencyKey: "k", run: { system: "S", messages: [{ role: "assistant", content: "x" }], tools: [] } },
    { userId: "u1", idempotencyKey: "k", run: { system: "S", messages: [{ role: "user", content: "x" }], tools: [{ name: "bad name", parameters: {} }] } },
  ];
  for (const b of bad) assert.equal(validateJob(b, defaults).ok, false, JSON.stringify(b));
});

test("job ids are deterministic per (user, idempotency key) and safe as workflow ids", async () => {
  const a = await jobIdFor("u1", "k");
  assert.equal(a, await jobIdFor("u1", "k"));
  assert.notEqual(a, await jobIdFor("u2", "k"));
  assert.match(a, /^job_[a-f0-9]{32}$/);
});

test("callback origins: https only (localhost allowed), and the allow-list is enforced", () => {
  const allowed = parseAllowedOrigins("https://www.artispreneur.com, https://artispreneur.com/");
  assert.ok(isAllowedAppOrigin("https://artispreneur.com", allowed));
  assert.ok(!isAllowedAppOrigin("https://evil.example", allowed));
  assert.ok(!isAllowedAppOrigin("http://www.artispreneur.com", []));
  assert.ok(isAllowedAppOrigin("http://localhost:3000", []));
  assert.ok(!isAllowedAppOrigin("not a url", []));
});

test("tool bridge and callback are signed for the app audience and map HTTP errors", async () => {
  const seen: { url: string; headers: Record<string, string>; body: string }[] = [];
  let status = 200;
  const fetchImpl = (async (url: string, init: RequestInit) => {
    seen.push({ url, headers: init.headers as Record<string, string>, body: String(init.body) });
    if (status !== 200) return new Response(JSON.stringify({ error: "tool not allowed" }), { status });
    return new Response(JSON.stringify({ ok: true, output: { created: true } }), { status: 200 });
  }) as unknown as typeof fetch;
  const req = { jobId: "job_1", userId: "u1", toolName: "create_file", toolCallId: "c1", input: { a: 1 }, meta: {} };
  assert.deepEqual(await callAppTool({ secret: SECRET, baseUrl: "https://www.artispreneur.com", fetchImpl }, req), { created: true });
  const s = seen[0];
  assert.equal(s.url, "https://www.artispreneur.com/api/agent-jobs/tools");
  const v = await verifyRequest(SECRET, { audience: "app", method: "POST", path: "/api/agent-jobs/tools", body: s.body, timestamp: s.headers[TIMESTAMP_HEADER], signature: s.headers[SIGNATURE_HEADER] });
  assert.deepEqual(v, { ok: true });
  const wrongAudience = await verifyRequest(SECRET, { audience: "worker", method: "POST", path: "/api/agent-jobs/tools", body: s.body, timestamp: s.headers[TIMESTAMP_HEADER], signature: s.headers[SIGNATURE_HEADER] });
  assert.equal(wrongAudience.ok, false);

  status = 403;
  assert.deepEqual(await callAppTool({ secret: SECRET, baseUrl: "https://www.artispreneur.com", fetchImpl }, req), { error: "tool not allowed" });
  status = 502;
  await assert.rejects(callAppTool({ secret: SECRET, baseUrl: "https://www.artispreneur.com", fetchImpl }, req), (e: unknown) => e instanceof AppBridgeError && e.retryable);
  await assert.rejects(postCallback({ secret: SECRET, baseUrl: "https://www.artispreneur.com", fetchImpl }, { jobId: "j", userId: "u", agentKind: "main", state: "succeeded", meta: {} }), /HTTP 502/);
  status = 200;
  await postCallback({ secret: SECRET, baseUrl: "https://www.artispreneur.com", fetchImpl }, { jobId: "j", userId: "u", agentKind: "main", state: "succeeded", meta: {} });
  assert.equal(seen[seen.length - 1].url, "https://www.artispreneur.com/api/agent-jobs/callback");
});

test("validateJob keeps pool \"house\" and drops any other pool value", () => {
  const defaults = { model: "openai/gpt-4.1-mini", maxSteps: 25, maxOutputTokens: 4096 };
  const base = { userId: "u1", agentKind: "main", idempotencyKey: "k", run: { system: "S", messages: [{ role: "user", content: "hi" }], tools: [] } };
  const house = validateJob({ ...base, run: { ...base.run, pool: "house" } }, defaults);
  assert.ok(house.ok && house.job.run.pool === "house");
  const other = validateJob({ ...base, run: { ...base.run, pool: "gpu-farm" } }, defaults);
  assert.ok(other.ok && other.job.run.pool === undefined);
});
