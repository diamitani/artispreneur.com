import test from "node:test";
import assert from "node:assert/strict";
import { A2A_ERRORS, A2AError, buildAgentCard, checkVersion, parseSendMessage, taskFromRun } from "../lib/a2a/protocol";
import { a2aAgent, a2aAgents, a2aEnabled, agentName } from "../lib/a2a/registry";
import { handleA2A, type GatewayDeps, type Harness } from "../lib/a2a/gateway";
import { rostrSkill } from "../lib/rostr/skills";
import { TEXT_WORKER_SKILLS } from "../lib/rostr/agents";

const RUN = "11111111-1111-4111-8111-111111111111";
const content = a2aAgent("content-producer")!;

function harness(over: Partial<Harness> = {}): Harness & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    async create(i) { calls.push(`create:${i.skill}`); return { status: 201, body: { run_id: RUN, execution: "available" } }; },
    async execute() { calls.push("execute"); return { status: 200, body: {} }; },
    async get() { calls.push("get"); return { status: 200, body: { id: RUN, status: "done", skillName: "generate-social-media-content", tasks: [{ output: "Draft post [CONFIRM: release date]" }], receipt: { complete: false, unverified: ["human review"], rejected: [], checks: [] } } }; },
    ...over,
  };
}
function deps(h: Harness, authed = true): GatewayDeps {
  return { origin: "https://www.artispreneur.com", agent: content, harness: h, authenticate: async () => (authed ? { id: "artist-1" } : null) };
}
function rpc(method: string, params: unknown, headers: Record<string, string> = {}) {
  return new Request("https://www.artispreneur.com/a2a/agents/content-producer", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer x", "a2a-version": "1.0", ...headers },
    body: JSON.stringify({ jsonrpc: "2.0", id: 7, method, params }),
  });
}
const send = (extra: Record<string, unknown> = {}, text = "Announce my single Night Drive") => ({
  message: { messageId: "m1", role: "ROLE_USER", parts: [{ text }], metadata: { skill: "generate-social-media-content" }, ...extra },
});
const json = async (r: Response) => (await r.json()) as any;

test("A2A is off unless both its flag and the harness flag are on", () => {
  assert.equal(a2aEnabled({}), false);
  assert.equal(a2aEnabled({ A2A_ENABLED: "true" }), false);
  assert.equal(a2aEnabled({ ARTISPRENEUR_HARNESS_ENABLED: "true" }), false);
  assert.equal(a2aEnabled({ A2A_ENABLED: "true", ARTISPRENEUR_HARNESS_ENABLED: "true" }), true);
});

test("every advertised skill is one the harness can actually run", () => {
  const agents = a2aAgents();
  assert.ok(agents.length >= 2);
  for (const a of agents) {
    assert.ok(a.skills.length > 0, a.slug);
    for (const s of a.skills) {
      const c = rostrSkill(s.id)!;
      assert.equal(c.owner, a.slug);
      assert.equal(c.kind, "shop");
      assert.equal(c.availability, "queued_only");
      assert.ok(TEXT_WORKER_SKILLS.has(s.id), `${s.id} has an agents/<slug> folder`);
    }
  }
  assert.equal(agentName("legal-business-setup-agent"), "Legal Business Setup Agent");
});

test("agent card has every field the 1.0 spec requires and claims only what works", () => {
  const card = buildAgentCard("https://www.artispreneur.com", content);
  for (const k of ["name", "description", "supportedInterfaces", "version", "capabilities", "defaultInputModes", "defaultOutputModes", "skills"]) assert.ok(k in card, k);
  assert.deepEqual(card.supportedInterfaces, [{ url: "https://www.artispreneur.com/a2a/agents/content-producer", protocolBinding: "JSONRPC", protocolVersion: "1.0" }]);
  assert.deepEqual(card.capabilities, { streaming: false, pushNotifications: false, extendedAgentCard: false });
  for (const s of card.skills) for (const k of ["id", "name", "description", "tags"]) assert.ok(k in s, k);
  assert.ok(card.securitySchemes.artistBearer.httpAuthSecurityScheme.scheme === "Bearer");
  assert.match(card.description, /draft/i);
});

test("version header: only 1.0; missing or empty is read as 0.3 and refused", () => {
  assert.equal(checkVersion("1.0"), null);
  for (const v of [null, "", "0.3", "2.0"]) assert.equal(checkVersion(v)?.code, A2A_ERRORS.VersionNotSupported);
});

test("SendMessage params: text only, user role, no taskId, bounded", () => {
  assert.equal(parseSendMessage(send()).text, "Announce my single Night Drive");
  const code = (p: unknown) => { try { parseSendMessage(p); } catch (e) { return (e as A2AError).code; } return 0; };
  assert.equal(code({}), A2A_ERRORS.InvalidParams);
  assert.equal(code(send({ role: "ROLE_AGENT" })), A2A_ERRORS.InvalidParams);
  assert.equal(code(send({ taskId: RUN })), A2A_ERRORS.InvalidParams);
  assert.equal(code(send({ parts: [{ url: "https://x.test/a.pdf" }] })), A2A_ERRORS.ContentTypeNotSupported);
  assert.equal(code(send({}, "x".repeat(6001))), A2A_ERRORS.InvalidParams);
  assert.equal(code(send({ metadata: { skill: "Bad Skill!" } })), A2A_ERRORS.InvalidParams);
});

test("a finished run is COMPLETED with the draft and an honest receipt; failed and queued map too", () => {
  const done = taskFromRun({ id: RUN, status: "done", skillName: "generate-social-media-content", tasks: [{ output: "the draft" }], receipt: { complete: false, unverified: ["human review"], rejected: [] } }, "content-producer");
  assert.equal(done.status.state, "TASK_STATE_COMPLETED");
  assert.equal(done.artifacts?.[0].parts[0] && "text" in done.artifacts[0].parts[0] && done.artifacts[0].parts[0].text, "the draft");
  assert.equal((done.metadata as any).draftOnly, true);
  assert.equal((done.metadata as any).verifiedComplete, false);
  assert.equal(taskFromRun({ id: RUN, status: "failed" }, "a").status.state, "TASK_STATE_FAILED");
  assert.equal(taskFromRun({ id: RUN, status: "queued" }, "a").status.state, "TASK_STATE_SUBMITTED");
  assert.equal(taskFromRun({ id: RUN, status: "running" }, "a").status.state, "TASK_STATE_WORKING");
  assert.equal(taskFromRun({ id: RUN, status: "failed" }, "a").artifacts, undefined, "no draft on a failed run");
});

test("gateway: no token is 401 with a challenge; the harness is never touched", async () => {
  const h = harness();
  const res = await handleA2A(rpc("SendMessage", send()), deps(h, false));
  assert.equal(res.status, 401);
  assert.match(res.headers.get("www-authenticate") ?? "", /^Bearer/);
  assert.deepEqual(h.calls, []);
});

test("gateway: transport rules (method, content type, JSON, version)", async () => {
  const d = deps(harness());
  assert.equal((await handleA2A(new Request("https://x.test/a2a", { method: "GET" }), d)).status, 405);
  const wrongType = new Request("https://x.test/a2a", { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" });
  assert.equal((await handleA2A(wrongType, d)).status, 415);
  const garbage = new Request("https://x.test/a2a", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer x", "a2a-version": "1.0" }, body: "{nope" });
  assert.equal((await json(await handleA2A(garbage, d))).error.code, A2A_ERRORS.ParseError);
  const noVersion = rpc("GetTask", { id: RUN }, { "a2a-version": "" });
  const body = await json(await handleA2A(noVersion, d));
  assert.equal(body.error.code, A2A_ERRORS.VersionNotSupported);
  assert.equal(body.error.data[0].reason, "VERSION_NOT_SUPPORTED");
  assert.equal((await json(await handleA2A(rpc("Nope", {}), d))).error.code, A2A_ERRORS.MethodNotFound);
});

test("SendMessage runs the harness once and returns a Task with the draft", async () => {
  const h = harness();
  const body = await json(await handleA2A(rpc("SendMessage", send()), deps(h)));
  assert.equal(body.id, 7);
  assert.equal(body.result.task.id, RUN);
  assert.equal(body.result.task.status.state, "TASK_STATE_COMPLETED");
  assert.match(body.result.task.artifacts[0].parts[0].text, /CONFIRM/);
  assert.deepEqual(h.calls, ["create:generate-social-media-content", "execute", "get"]);
});

test("with several skills and none named, the agent asks which; no run is created", async () => {
  const h = harness();
  const { skill: _skill, ...noSkill } = send().message.metadata as { skill: string };
  const params = send({ metadata: noSkill });
  const body = await json(await handleA2A(rpc("SendMessage", params), deps(h)));
  assert.equal(body.result.message.role, "ROLE_AGENT");
  assert.equal(body.result.message.metadata.reason, "skill_required");
  assert.deepEqual(h.calls, []);
});

test("a skill from another agent is rejected before any run", async () => {
  const h = harness();
  const body = await json(await handleA2A(rpc("SendMessage", send({ metadata: { skill: "create-an-artist-bio" } })), deps(h)));
  assert.equal(body.error.code, A2A_ERRORS.InvalidParams);
  assert.deepEqual(h.calls, []);
});

test("not entitled (402) is an agent message with an upgrade path, and nothing executes", async () => {
  const h = harness({ create: async () => ({ status: 402, body: { error: "skill_not_entitled" } }) });
  const body = await json(await handleA2A(rpc("SendMessage", send()), deps(h)));
  assert.equal(body.result.message.metadata.reason, "skill_not_entitled");
  assert.equal(body.result.message.metadata.upgradeUrl, "/pricing");
  assert.equal(body.result.task, undefined);
  assert.deepEqual(h.calls, []);
});

test("shared AI paused (no own key) is an agent message pointing to Settings, never a raw error", async () => {
  const hold = { status: 503, body: { error: "Shared AI is paused to protect artist data. Use your own AI key in Settings to continue.", code: "SHARED_MODEL_PRIVACY_HOLD" } };
  const h = harness({ create: async () => hold });
  const body = await json(await handleA2A(rpc("SendMessage", send()), deps(h)));
  assert.equal(body.result.message.metadata.reason, "own_key_required");
  assert.equal(body.result.task, undefined);
  assert.deepEqual(h.calls, []);
});

test("preview used up at execute time (402) is the same refusal, not a task", async () => {
  const h = harness({ execute: async () => ({ status: 402, body: { error: "skill_not_entitled" } }) });
  const body = await json(await handleA2A(rpc("SendMessage", send()), deps(h)));
  assert.equal(body.result.message.metadata.reason, "skill_not_entitled");
});

test("rate limit, SSN-style input and harness outages map to honest errors", async () => {
  const limited = harness({ create: async () => ({ status: 429, body: { error: "rate_limited" }, retryAfter: "42" }) });
  const r1 = await json(await handleA2A(rpc("SendMessage", send()), deps(limited)));
  assert.equal(r1.error.data[0].reason, "RATE_LIMITED");
  assert.equal(r1.error.data[0].metadata.retryAfterSeconds, "42");
  const sensitive = harness({ create: async () => ({ status: 400, body: { error: "sensitive_identifier_not_accepted" } }) });
  assert.equal((await json(await handleA2A(rpc("SendMessage", send()), deps(sensitive)))).error.code, A2A_ERRORS.InvalidParams);
  const down = harness({ create: async () => ({ status: 503, body: { error: "harness_storage_unavailable" } }) });
  assert.equal((await json(await handleA2A(rpc("SendMessage", send()), deps(down)))).error.code, A2A_ERRORS.InternalError);
});

test("GetTask: found, malformed id, someone else's, and another agent's task", async () => {
  const d = deps(harness());
  assert.equal((await json(await handleA2A(rpc("GetTask", { id: RUN }), d))).result.task.id, RUN);
  assert.equal((await json(await handleA2A(rpc("GetTask", { id: "not-a-uuid" }), d))).error.code, A2A_ERRORS.InvalidParams);
  const none = deps(harness({ get: async () => ({ status: 404, body: { error: "not_found" } as any }) }));
  assert.equal((await json(await handleA2A(rpc("GetTask", { id: RUN }), none))).error.code, A2A_ERRORS.TaskNotFound);
  const other = deps(harness({ get: async () => ({ status: 200, body: { id: RUN, status: "done", skillName: "create-an-artist-bio" } }) }));
  assert.equal((await json(await handleA2A(rpc("GetTask", { id: RUN }), other))).error.code, A2A_ERRORS.TaskNotFound);
});

test("CancelTask, streaming, push and extended card are refused as the card says", async () => {
  const d = deps(harness());
  assert.equal((await json(await handleA2A(rpc("CancelTask", { id: RUN }), d))).error.code, A2A_ERRORS.TaskNotCancelable);
  for (const m of ["SendStreamingMessage", "SubscribeToTask", "GetExtendedAgentCard"]) {
    assert.equal((await json(await handleA2A(rpc(m, {}), d))).error.code, A2A_ERRORS.UnsupportedOperation, m);
  }
  assert.equal((await json(await handleA2A(rpc("CreateTaskPushNotificationConfig", {}), d))).error.code, A2A_ERRORS.PushNotificationNotSupported);
});
