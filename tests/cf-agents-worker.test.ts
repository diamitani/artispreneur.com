import test from "node:test";
import assert from "node:assert/strict";
import {
  ROSTR_SKILL_TO_WORKER_AGENT, TICKET_HEADER, WorkerAgentError, approveWorkerRun, cfAgentsWorkerConfig,
  mintTicket, readWorkerRun, runWorkerAgent, workerAgentForSkill,
  ARTIE_SKILL_TO_WORKER, artieWorkerMode, artieWorkerRoute,
} from "../lib/agents/cf-agents-worker";
import { AGENTS } from "../cloudflare/src/registry.generated";
import { TEXT_WORKER_SKILLS } from "../lib/rostr/agents";

// The Worker's own verifier (cloudflare/ is outside the app tsconfig, so load it untyped).
type Verify = (secret: string, ticket: string | null, want: { agent: string; scope: string; subject: string; nowSeconds: number }) => Promise<{ ok: true; payload: { artistId: string } } | { ok: false; reason: string }>;
const workerTicket = "../cloudflare/src/core/ticket.ts";
const verifyTicket: Verify = async (...args) => ((await import(workerTicket)) as { verifyTicket: Verify }).verifyTicket(...args);

const SECRET = "t".repeat(48);
const ON = { CF_AGENTS_WORKER_ENABLED: "true", CF_AGENTS_WORKER_URL: "https://artispreneur-agents.example.workers.dev/", AGENTS_TICKET_SECRET: SECRET };

test("off unless the flag, an https URL and a 32+ char secret are all set", () => {
  assert.equal(cfAgentsWorkerConfig({}), null);
  assert.equal(cfAgentsWorkerConfig({ ...ON, CF_AGENTS_WORKER_ENABLED: "1" }), null);
  assert.equal(cfAgentsWorkerConfig({ ...ON, CF_AGENTS_WORKER_URL: undefined }), null);
  assert.equal(cfAgentsWorkerConfig({ ...ON, CF_AGENTS_WORKER_URL: "http://insecure.example" }), null);
  assert.equal(cfAgentsWorkerConfig({ ...ON, CF_AGENTS_WORKER_URL: "not a url" }), null);
  assert.equal(cfAgentsWorkerConfig({ ...ON, AGENTS_TICKET_SECRET: "short" }), null);
  const cfg = cfAgentsWorkerConfig(ON)!;
  assert.equal(cfg.baseUrl, "https://artispreneur-agents.example.workers.dev");
  assert.deepEqual(Array.from(cfg.agents), ["artist-bio"], "starts with one agent");
  assert.equal(cfg.timeoutMs, 45_000);
});

test("only skills whose agent is enabled route to the Worker", () => {
  const one = cfAgentsWorkerConfig(ON);
  assert.equal(workerAgentForSkill("create-an-artist-bio", one), "artist-bio");
  assert.equal(workerAgentForSkill("generate-social-media-content", one), null);
  assert.equal(workerAgentForSkill("create-an-artist-bio", null), null);
  const all = cfAgentsWorkerConfig({ ...ON, CF_AGENTS_WORKER_AGENTS: "artist-bio, social-content,video-treatment,BAD SLUG" })!;
  assert.deepEqual(Array.from(all.agents), ["artist-bio", "social-content", "video-treatment"]);
  assert.equal(workerAgentForSkill("write-music-video-treatment", all), "video-treatment");
  assert.equal(workerAgentForSkill("unknown-skill", all), null);
});

test("every mapped skill exists as a runnable playbook on the Worker", () => {
  for (const [skill, slug] of Object.entries(ROSTR_SKILL_TO_WORKER_AGENT)) {
    const agent = AGENTS.find((a) => a.id === slug);
    assert.ok(agent, slug);
    const def = agent!.skills.find((s) => s.id === skill);
    assert.ok(def, `${slug}/${skill}`);
    assert.equal(def!.maturity, "playbook");
  }
});

test("every harness skill has a route to the one agent runtime", () => {
  // AGENTS.md: the Cloudflare Worker is the one agent runtime. A harness skill
  // with no Worker row could only ever run in the app, so new agents/<slug>/
  // folders must add their row to ROSTR_SKILL_TO_WORKER_AGENT.
  for (const skill of Array.from(TEXT_WORKER_SKILLS)) {
    assert.ok(ROSTR_SKILL_TO_WORKER_AGENT[skill], `harness skill "${skill}" has no Worker agent in ROSTR_SKILL_TO_WORKER_AGENT`);
  }
  const contracts = cfAgentsWorkerConfig({ ...ON, CF_AGENTS_WORKER_AGENTS: "contracts-agent" });
  assert.equal(workerAgentForSkill("license-music", contracts), "contracts-agent");
  assert.equal(workerAgentForSkill("create-an-artist-bio", contracts), null, "only listed agents route");
});

test("minted tickets verify on the Worker side for exactly one agent, scope and subject", async () => {
  const now = Math.floor(Date.now() / 1000);
  const ticket = await mintTicket(SECRET, { agent: "artist-bio", artistId: "u1", scope: "run", subject: "create-an-artist-bio", nowSeconds: now });
  const ok = await verifyTicket(SECRET, ticket, { agent: "artist-bio", scope: "run", subject: "create-an-artist-bio", nowSeconds: now });
  assert.equal(ok.ok, true);
  assert.equal(ok.ok && ok.payload.artistId, "u1");
  assert.equal((await verifyTicket(SECRET, ticket, { agent: "social-content", scope: "run", subject: "create-an-artist-bio", nowSeconds: now })).ok, false);
  assert.equal((await verifyTicket(SECRET, ticket, { agent: "artist-bio", scope: "approve", subject: "create-an-artist-bio", nowSeconds: now })).ok, false);
  assert.equal((await verifyTicket("x".repeat(48), ticket, { agent: "artist-bio", scope: "run", subject: "create-an-artist-bio", nowSeconds: now })).ok, false);
  const long = await mintTicket(SECRET, { agent: "a", artistId: "u", scope: "read", subject: "s", ttlSeconds: 99999, nowSeconds: now });
  assert.equal((await verifyTicket(SECRET, long, { agent: "a", scope: "read", subject: "s", nowSeconds: now })).ok, true, "ttl is clamped to the Worker max");
});

test("run, read and approve call the Worker contract with a fresh ticket each", async () => {
  const cfg = cfAgentsWorkerConfig(ON)!;
  const calls: Array<{ url: string; method: string; ticket: string; body?: string }> = [];
  const runId = "0b6f3a52-3c1e-4f6f-9d55-7a2a8e8f1c11";
  const fakeFetch = async (url: string, init: RequestInit) => {
    const h = init.headers as Record<string, string>;
    calls.push({ url, method: String(init.method), ticket: h[TICKET_HEADER], body: init.body as string | undefined });
    return new Response(JSON.stringify({ run_id: runId, agent: "artist-bio", skill: "create-an-artist-bio", status: "draft_pending_review",
      draft: "## Short bio\nMaya Reyes...", receipt: { complete: false, checks: [], unverified: ["review"], rejected: [] }, trace_id: "t1", model: "anthropic/x" }), { status: 201 });
  };
  const run = await runWorkerAgent(cfg, { agent: "artist-bio", skill: "create-an-artist-bio", artistId: "u1", facts: "I'm Maya." }, fakeFetch);
  assert.equal(run.runId, runId);
  assert.equal(run.status, "draft_pending_review");
  await readWorkerRun(cfg, { agent: "artist-bio", runId, artistId: "u1" }, fakeFetch);
  await approveWorkerRun(cfg, { agent: "artist-bio", runId, artistId: "u1" }, fakeFetch);
  assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), [
    "POST https://artispreneur-agents.example.workers.dev/v1/agents/artist-bio/runs",
    `GET https://artispreneur-agents.example.workers.dev/v1/agents/artist-bio/runs/${runId}`,
    `POST https://artispreneur-agents.example.workers.dev/v1/agents/artist-bio/runs/${runId}/approve`,
  ]);
  assert.deepEqual(JSON.parse(calls[0].body!), { skill: "create-an-artist-bio", facts: "I'm Maya." });
  assert.equal(new Set(calls.map((c) => c.ticket)).size, 3, "one ticket per request");
  const now = Math.floor(Date.now() / 1000);
  assert.equal((await verifyTicket(SECRET, calls[1].ticket, { agent: "artist-bio", scope: "read", subject: runId, nowSeconds: now })).ok, true);
  assert.equal((await verifyTicket(SECRET, calls[2].ticket, { agent: "artist-bio", scope: "approve", subject: runId, nowSeconds: now })).ok, true);
});

test("errors carry only the Worker's safe code, never the body", async () => {
  const cfg = cfAgentsWorkerConfig(ON)!;
  const input = { agent: "artist-bio", skill: "create-an-artist-bio", artistId: "u1", facts: "f" };
  const fail = (status: number, body: string) => async () => new Response(body, { status });
  await assert.rejects(runWorkerAgent(cfg, input, fail(503, JSON.stringify({ error: "service_unconfigured", message: "secret stuff" }))),
    (e: unknown) => e instanceof WorkerAgentError && e.status === 503 && e.code === "service_unconfigured" && !e.message.includes("secret"));
  await assert.rejects(runWorkerAgent(cfg, input, fail(500, "<html>boom</html>")), (e: unknown) => e instanceof WorkerAgentError && e.code === "http_error");
  await assert.rejects(runWorkerAgent(cfg, input, fail(201, JSON.stringify({ ok: true }))), (e: unknown) => e instanceof WorkerAgentError && e.code === "bad_response");
  await assert.rejects(runWorkerAgent(cfg, input, async () => { throw new TypeError("fetch failed"); }), (e: unknown) => e instanceof WorkerAgentError && e.status === 0 && e.code === "unreachable");
});

test("pool \"house\" goes in the run body only when asked", async () => {
  const cfg = cfAgentsWorkerConfig(ON)!;
  const bodies: string[] = [];
  const f = async (_url: string, init: RequestInit) => {
    bodies.push(String(init.body));
    return new Response(JSON.stringify({ run_id: "r", agent: "artist-bio", skill: "create-an-artist-bio", status: "draft_pending_review", draft: "x", receipt: {} }), { status: 201 });
  };
  await runWorkerAgent(cfg, { agent: "artist-bio", skill: "create-an-artist-bio", artistId: "u1", facts: "f", pool: "house" }, f);
  await runWorkerAgent(cfg, { agent: "artist-bio", skill: "create-an-artist-bio", artistId: "u1", facts: "f" }, f);
  assert.equal(JSON.parse(bodies[0]).pool, "house");
  assert.equal("pool" in JSON.parse(bodies[1]), false);
});

test("Artie routing: paid to the main model, free to the house pool only on \"all\", BYOK never", () => {
  const cfg = cfAgentsWorkerConfig(ON)!;
  assert.equal(artieWorkerMode({}), "off");
  assert.equal(artieWorkerMode({ ARTIE_VIA_AGENTS_WORKER: "Paid" }), "paid");
  assert.equal(artieWorkerMode({ ARTIE_VIA_AGENTS_WORKER: "yes" }), "off");
  const base = { cfg, skillSlug: "artist-bio", ownKey: false };
  assert.equal(artieWorkerRoute({ ...base, mode: "off", tier: "pro" }), null);
  assert.deepEqual(artieWorkerRoute({ ...base, mode: "paid", tier: "pro" }), { agent: "artist-bio", skill: "create-an-artist-bio" });
  assert.equal(artieWorkerRoute({ ...base, mode: "paid", tier: "free" }), null);
  assert.deepEqual(artieWorkerRoute({ ...base, mode: "all", tier: "free" }), { agent: "artist-bio", skill: "create-an-artist-bio", pool: "house" });
  assert.deepEqual(artieWorkerRoute({ ...base, mode: "all", tier: undefined }), { agent: "artist-bio", skill: "create-an-artist-bio", pool: "house" }, "unknown tier is free");
  assert.equal(artieWorkerRoute({ ...base, mode: "all", tier: "label", ownKey: true }), null, "BYOK stays in the app");
  assert.equal(artieWorkerRoute({ ...base, mode: "all", tier: "pro", cfg: null }), null);
  assert.equal(artieWorkerRoute({ ...base, mode: "all", tier: "pro", skillSlug: "unknown-skill" }), null);
});

test("every Artie skill maps to a real Worker agent and skill", () => {
  for (const [slug, t] of Object.entries(ARTIE_SKILL_TO_WORKER)) {
    const agent = AGENTS.find((a) => a.id === t.agent);
    assert.ok(agent, `${slug}: agent ${t.agent} exists`);
    assert.equal(agent!.skills.find((s) => s.id === t.skill)?.maturity, "playbook", `${slug}: ${t.agent}/${t.skill} is a runnable playbook`);
  }
});
