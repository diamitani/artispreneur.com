/**
 * Background jobs on the Cloudflare agent runtime: the app side of the
 * contract (signing, routing heuristics, tool specs, the chat stream the UI
 * parses) plus a cross-check that the Worker accepts exactly what the app sends.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tool } from "ai";
import { z } from "zod";
import { signRequest, verifyRequest, SIGNATURE_HEADER, TIMESTAMP_HEADER, MAX_SKEW_SECONDS } from "../lib/agent/job-signing";
import {
  BACKGROUND_JOB_TOOL_NAME,
  BACKGROUND_TOOL_NAMES,
  appBaseUrl,
  backgroundEligible,
  backgroundJobStream,
  backgroundReason,
  finishedReplyText,
  flattenForJob,
  parseTriggers,
  toolSpecsFrom,
} from "../lib/agent/background";
import { filesFromToolOutput, type JobRun } from "../lib/agent/job-contract";
import { jobRunLimits } from "../lib/agent/limits";
import { validateJob } from "../cloudflare/src/jobs/validate";

const SECRET = "k".repeat(48);

test("HMAC signing: round trip, audience-bound, body-bound, time-bound, fails closed", async () => {
  const now = Date.UTC(2026, 10, 13, 22, 0, 0);
  const h = await signRequest(SECRET, { audience: "worker", method: "post", path: "/jobs", body: '{"a":1}', now });
  const base = { audience: "worker" as const, method: "POST", path: "/jobs", body: '{"a":1}', timestamp: h[TIMESTAMP_HEADER], signature: h[SIGNATURE_HEADER], now };
  assert.deepEqual(await verifyRequest(SECRET, base), { ok: true });
  assert.deepEqual(await verifyRequest(SECRET, { ...base, audience: "app" }), { ok: false, reason: "bad_signature" });
  assert.deepEqual(await verifyRequest(SECRET, { ...base, body: '{"a":2}' }), { ok: false, reason: "bad_signature" });
  assert.deepEqual(await verifyRequest(SECRET, { ...base, path: "/jobs?x=1" }), { ok: false, reason: "bad_signature" });
  assert.deepEqual(await verifyRequest("other".repeat(10), base), { ok: false, reason: "bad_signature" });
  assert.deepEqual(await verifyRequest(SECRET, { ...base, now: now + (MAX_SKEW_SECONDS + 5) * 1000 }), { ok: false, reason: "stale" });
  assert.deepEqual(await verifyRequest(SECRET, { ...base, signature: null }), { ok: false, reason: "missing" });
  assert.deepEqual(await verifyRequest("short", base), { ok: false, reason: "no_secret" });
  assert.deepEqual(await verifyRequest(undefined, base), { ok: false, reason: "no_secret" });
  await assert.rejects(signRequest("short", { audience: "app", method: "POST", path: "/" }), /at least 32/);
});

test("what goes to the background: explicit asks, EPK builds, files, multi-step runs", () => {
  const yes: [string, string][] = [
    ["Run this as a background job: research 20 Chicago venues for my tour", "explicit"],
    ["Do it in the background, I'll check later", "explicit"],
    ["Build my EPK for booking agents", "epk"],
    ["Can you make a press kit for my single?", "epk"],
    ["Make me a tour budget spreadsheet", "file"],
    ["Export the release plan as a docx", "file"],
    ["Create a pitch deck for the label meeting", "file"],
    ["Put together a full release campaign for my EP, step by step", "multi_step"],
  ];
  for (const [text, reason] of yes) assert.equal(backgroundReason(text), reason, text);
  const no = [
    "What's an EPK?",
    "How do I register with a PRO?",
    "Thanks! Looks good.",
    "Yes, go ahead and add that roadmap step",
    "Should I send a PDF or a link to curators?",
  ];
  for (const text of no) assert.equal(backgroundReason(text), null, text);
  assert.equal(backgroundReason("Here's my info", { isEpkRequest: true }), null, "an EPK skill match alone isn't a build");
  assert.equal(backgroundReason("Write it up", { isEpkRequest: true }), null);
  assert.equal(backgroundReason("Build it", { isEpkRequest: true }), "epk");
  assert.equal(backgroundReason("Build my EPK", { triggers: parseTriggers("explicit,file") }), null, "LONG_RUN_TRIGGERS narrows");
  assert.deepEqual(parseTriggers(undefined), ["explicit", "epk", "file", "multi_step"]);
  assert.deepEqual(parseTriggers("file, nonsense"), ["file"]);
});

test("only paid, signed-in, text-only turns with a durable backend go to the background", () => {
  const ok = { durableBackend: true, paidGateway: true, needsVision: false, signedIn: true };
  assert.equal(backgroundEligible(ok), true);
  assert.equal(backgroundEligible({ ...ok, durableBackend: false }), false, "default: no env, no background");
  assert.equal(backgroundEligible({ ...ok, paidGateway: false }), false, "BYOK keys and the free pool never leave the app");
  assert.equal(backgroundEligible({ ...ok, needsVision: true }), false, "image turns stay inline");
  assert.equal(backgroundEligible({ ...ok, signedIn: false }), false);
});

test("background tools are reads and deliverables only: no account writes, connected apps or nested spend", () => {
  for (const banned of ["add_roadmap_step", "update_roadmap_step", "manage_contacts", "manage_submissions", "run_app_action", "find_app_actions", "create_sub_agent", "create_video", "run_computer_code"]) {
    assert.ok(!(BACKGROUND_TOOL_NAMES as readonly string[]).includes(banned), banned);
  }
  assert.ok((BACKGROUND_TOOL_NAMES as readonly string[]).includes("create_file"));
  assert.ok((BACKGROUND_TOOL_NAMES as readonly string[]).includes("build_complete_epk"));
  // Every backend agent gets web search: background jobs share the core
  // read-only research tools with live chat.
  assert.ok((BACKGROUND_TOOL_NAMES as readonly string[]).includes("web_search"));
  assert.ok((BACKGROUND_TOOL_NAMES as readonly string[]).includes("fetch_web_page"));
});

test("background tool set wires web_search/fetch_web_page from the same research factory as live chat", () => {
  const tools = readFileSync("app/api/chat/background-tools.ts", "utf8");
  assert.ok(tools.includes('import { createResearchTools } from "./research-tools"'));
  assert.ok(tools.includes("web_search: research.web_search"));
  assert.ok(tools.includes("fetch_web_page: research.fetch_web_page"));
  // The search key stays server-side in the app: no env key name in the
  // Worker-facing tool set, and the core chain reads EXA_AI_API_KEY.
  const chain = readFileSync("lib/agent/web-search.ts", "utf8");
  assert.ok(chain.includes("process.env.EXA_AI_API_KEY"));
  assert.ok(chain.includes('"https://api.exa.ai/search"'));
  const health = readFileSync("app/api/health/route.ts", "utf8");
  assert.ok(health.includes("exaSearch: Boolean(process.env.EXA_AI_API_KEY"));
});

test("tool specs come from the same AI SDK tools, as JSON Schema, allow-listed", async () => {
  const specs = await toolSpecsFrom({
    create_file: tool({ description: "Make a file", inputSchema: z.object({ format: z.enum(["pdf", "docx"]), title: z.string() }), execute: async () => ({}) }),
    add_roadmap_step: tool({ description: "write", inputSchema: z.object({ title: z.string() }), execute: async () => ({}) }),
  });
  assert.equal(specs.length, 1);
  assert.equal(specs[0].name, "create_file");
  assert.equal(specs[0].runs, "app");
  const params = specs[0].parameters as { type: string; properties: Record<string, { enum?: string[] }>; required: string[] };
  assert.equal(params.type, "object");
  assert.deepEqual(params.properties.format.enum, ["pdf", "docx"]);
  assert.deepEqual([...params.required].sort(), ["format", "title"]);
});

test("history is flattened to text; attachments become an honest note", () => {
  const turns = flattenForJob([
    { role: "system", content: "x" },
    { role: "user", content: [{ type: "text", text: "Here's my bio" }, { type: "text", text: "[bio.docx] Nova is a singer" }] },
    { role: "assistant", content: "Got it." },
    { role: "user", content: [{ type: "image", image: new Uint8Array([1]) }, { type: "text", text: "Build my EPK" }] },
  ] as never);
  assert.deepEqual(turns, [
    { role: "user", content: "Here's my bio\n\n[bio.docx] Nova is a singer" },
    { role: "assistant", content: "Got it." },
    { role: "user", content: "[attachment not available in background jobs]\n\nBuild my EPK" },
  ]);
});

test("the queued reply is a UI-message SSE stream with a background_job tool part", async () => {
  const res = backgroundJobStream({ jobId: "job_" + "a".repeat(32), title: "EPK build · Publicist", agentName: "Publicist", text: "Started." }, { "x-conversation-id": "c1" });
  assert.match(res.headers.get("content-type") ?? "", /text\/event-stream/);
  assert.equal(res.headers.get("x-conversation-id"), "c1");
  const body = await res.text();
  const chunks = body.split("\n\n").filter((e) => e.startsWith("data: ") && !e.includes("[DONE]")).map((e) => JSON.parse(e.slice(6)));
  const input = chunks.find((c) => c.type === "tool-input-available");
  assert.equal(input.toolName, BACKGROUND_JOB_TOOL_NAME);
  assert.equal(input.input.jobId, "job_" + "a".repeat(32));
  assert.equal(chunks.find((c) => c.type === "tool-output-available").toolCallId, input.toolCallId);
  assert.equal(chunks.filter((c) => c.type === "text-delta").map((c) => c.delta).join(""), "Started.");
  assert.ok(body.endsWith("data: [DONE]\n\n"));
});

test("the finished reply lists files that the text didn't already link, and failures say nothing was sent", () => {
  const files = [{ file_name: "epk.pdf", download_url: "/api/files/1" }, { file_name: "one-sheet.docx", download_url: "/api/files/2" }];
  const done = finishedReplyText({ title: "EPK build", state: "succeeded", text: "Here it is: [epk.pdf](/api/files/1)", files });
  assert.match(done, /EPK build\*\* is done/);
  assert.match(done, /\[one-sheet\.docx\]\(\/api\/files\/2\)/);
  assert.equal(done.match(/\/api\/files\/1/g)?.length, 1);
  assert.match(finishedReplyText({ state: "failed", error: "model unavailable" }), /didn't finish: model unavailable\. Nothing was sent/);
  assert.deepEqual(filesFromToolOutput({ created: true, file_id: "f", file_name: "a.pdf", format: "pdf", download_url: "/api/files/f" }), [{ file_id: "f", file_name: "a.pdf", format: "pdf", download_url: "/api/files/f" }]);
  assert.deepEqual(filesFromToolOutput({ download_url: "https://evil.example/x", file_id: "f" }), [], "only app file links count");
});

test("the Worker accepts exactly the job the chat route builds (contract check)", () => {
  const run: JobRun = {
    system: "Shared prompt + Publicist soul + account context",
    messages: flattenForJob([{ role: "user", content: "Build my EPK" }] as never),
    model: "openai/gpt-4o-mini",
    maxSteps: jobRunLimits().maxSteps,
    maxOutputTokens: jobRunLimits().maxOutputTokens,
    tools: [{ name: "create_file", description: "d", parameters: { type: "object", properties: {} }, runs: "app" }],
    appBaseUrl: appBaseUrl({}, "https://www.artispreneur.com/api/chat"),
  };
  const v = validateJob({ userId: "8b1d7c1e-0000-4000-8000-000000000001", agentKind: "press", idempotencyKey: "turn-1", input: { prompt: "Build my EPK" }, run, meta: { title: "EPK build · Publicist", billing: { mode: "none" } } }, { model: "m", maxSteps: 25, maxOutputTokens: 4096 });
  assert.ok(v.ok, v.ok ? "" : v.error);
  if (v.ok) {
    assert.equal(v.job.run.maxSteps, 40);
    assert.equal(v.job.run.appBaseUrl, "https://www.artispreneur.com");
    assert.equal(v.job.run.system, run.system);
  }
  assert.equal(appBaseUrl({ AGENT_JOBS_APP_URL: "https://artispreneur.com/" }, "https://preview.vercel.app/api/chat"), "https://artispreneur.com");
});

test("chat route: background path is env-gated, falls back inline, and default behaviour is untouched", () => {
  const route = readFileSync("app/api/chat/route.ts", "utf8");
  assert.match(route, /const longRun = selectLongRunBackend\(\);/);
  assert.match(route, /longRun\.durable\s*\?\s*backgroundReason/);
  assert.match(route, /running inline/, "an enqueue failure falls through to the inline run");
  assert.match(route, /paidGateway: !onOwnKey && !isFreeTier && !freeRoute/);
  assert.match(route, /return backgroundJobStream\(/);
  assert.match(route, /stopWhen: stopWhenAnswered\(runLimits\.maxSteps\)/, "the inline loop is unchanged");
  const bridge = readFileSync("app/api/agent-jobs/tools/route.ts", "utf8");
  assert.match(bridge, /readSignedJobRequest/);
  assert.match(bridge, /isBackgroundTool\(b\.toolName\)/);
  const cb = readFileSync("app/api/agent-jobs/callback/route.ts", "utf8");
  assert.match(cb, /readSignedJobRequest/);
  assert.match(cb, /settleRunCredits|settlePaidAi/);
  const chat = readFileSync("components/agent/AgentChat.tsx", "utf8");
  assert.match(chat, /<BackgroundJobToolUI \/>/);
});
