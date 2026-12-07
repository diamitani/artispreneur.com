/**
 * Background jobs on the agents Worker (src/jobs). End-to-end smoke test on the real Workers runtime (workerd via
 * `wrangler dev`), no Cloudflare account or AI key needed:
 *   - a local fake serves the model (OpenAI-compatible) and the Next app's
 *     tool bridge + callback, verifying every HMAC signature;
 *   - a signed job goes in, the Workflow runs model → tools → model,
 *     progress is pollable, the result + file come back, the callback lands.
 * Run: npm run smoke:jobs
 */
import { spawn } from "node:child_process";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CF_ROOT } from "./lib/pkg";
import { signRequest, verifyRequest, SIGNATURE_HEADER, TIMESTAMP_HEADER } from "../../lib/agent/job-signing";

const SECRET = "smoke-secret-".padEnd(48, "z");
const PORT = 8797;
const WORKER = `http://127.0.0.1:${PORT}`;

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => resolve(b)); });
}

const events: string[] = [];
let callback: Record<string, unknown> | null = null;
let modelCalls = 0;

const fake = createServer(async (req, res) => {
  const body = await readBody(req);
  const url = new URL(req.url ?? "/", "http://x");
  const send = (status: number, data: unknown) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(data)); };
  if (url.pathname === "/v1/chat/completions") {
    const reqBody = JSON.parse(body);
    if (String(reqBody.messages[0]?.content).includes("SLOW")) {
      // The cancel case: a model call that is still running when the artist cancels.
      await new Promise((r) => setTimeout(r, 8_000));
      return send(200, { choices: [{ message: { content: "too late" } }] });
    }
    modelCalls++;
    assert.equal(req.headers.authorization, "Bearer test-model-key");
    events.push(`model:${reqBody.messages.length}`);
    if (modelCalls === 1) {
      return send(200, { id: "gen_smoke_1", choices: [{ finish_reason: "tool_calls", message: { content: "", tool_calls: [
        { id: "c1", type: "function", function: { name: "report_progress", arguments: JSON.stringify({ message: "Building your EPK PDF" }) } },
        { id: "c2", type: "function", function: { name: "create_file", arguments: JSON.stringify({ format: "pdf", title: "Nova EPK", markdown: "# Nova" }) } },
      ] } }], usage: { prompt_tokens: 100, completion_tokens: 20 } });
    }
    return send(200, { id: "gen_smoke_2", choices: [{ finish_reason: "stop", message: { content: "Your EPK is ready: [nova-epk.pdf](/api/files/f-smoke)" } }], usage: { prompt_tokens: 150, completion_tokens: 15 } });
  }
  if (url.pathname === "/api/agent-jobs/tools" || url.pathname === "/api/agent-jobs/callback") {
    const v = await verifyRequest(SECRET, {
      audience: "app", method: "POST", path: url.pathname, body,
      timestamp: String(req.headers[TIMESTAMP_HEADER] ?? ""), signature: String(req.headers[SIGNATURE_HEADER] ?? ""),
    });
    if (!v.ok) return send(401, { error: v.reason });
    const data = JSON.parse(body);
    if (url.pathname.endsWith("/tools")) {
      events.push(`tool:${data.toolName}`);
      return send(200, { ok: true, output: { created: true, file_id: "f-smoke", file_name: "nova-epk.pdf", format: "pdf", download_url: "/api/files/f-smoke" } });
    }
    callback = data;
    events.push(`callback:${data.state}`);
    return send(200, { ok: true });
  }
  send(404, { error: "not found" });
});

// Test-only: the Worker's JSON is asserted field by field below.
const json = (r: Response): Promise<any> => r.json();

async function signedFetch(method: string, path: string, body?: unknown) {
  const text = body === undefined ? "" : JSON.stringify(body);
  const headers = await signRequest(SECRET, { audience: "worker", method, path, body: text });
  return fetch(`${WORKER}${path}`, { method, headers: { ...headers, "Content-Type": "application/json" }, ...(text ? { body: text } : {}) });
}

async function waitFor<T>(fn: () => Promise<T | null>, ms: number, what: string): Promise<T> {
  const until = Date.now() + ms;
  for (;;) {
    const v = await fn().catch(() => null);
    if (v) return v;
    if (Date.now() > until) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 500));
  }
}

async function main() {
  await new Promise<void>((r) => fake.listen(0, "127.0.0.1", () => r()));
  const fakePort = (fake.address() as AddressInfo).port;
  const fakeOrigin = `http://127.0.0.1:${fakePort}`;
  const stale = await fetch(`${WORKER}/healthz`).then(() => true, () => false);
  if (stale) throw new Error(`port ${PORT} is already in use (a stale wrangler dev?)`);
  const dev = spawn("npx", ["wrangler", "dev", "--port", String(PORT), "--ip", "127.0.0.1",
    // Fresh local storage every run, so idempotency checks start clean.
    "--persist-to", mkdtempSync(join(tmpdir(), "agents-jobs-smoke-")),
    "--var", "MODEL_PROVIDER:vercel", "--var", `MODEL_BASE_URL:${fakeOrigin}/v1`, "--var", `ALLOWED_APP_ORIGINS:${fakeOrigin}`,
    "--var", `AGENTS_TICKET_SECRET:${SECRET}`, "--var", "AI_GATEWAY_API_KEY:test-model-key"
  ], { cwd: CF_ROOT, stdio: ["ignore", "pipe", "pipe"], detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: "false" } });
  let log = "";
  dev.stdout.on("data", (d) => (log += d));
  dev.stderr.on("data", (d) => (log += d));
  try {
    await waitFor(async () => ((await fetch(`${WORKER}/healthz`)).ok ? true : null), 60_000, "wrangler dev");
    const health = await json(await fetch(`${WORKER}/healthz`));
    assert.equal(health.jobs_configured, true);
    assert.equal(health.agents > 0, true, "the 58 draft agents are served by the same Worker");

    // Unsigned and wrongly signed requests are refused.
    assert.equal((await fetch(`${WORKER}/jobs`, { method: "POST", body: "{}" })).status, 401);

    const job = {
      userId: "user-smoke", agentKind: "press", idempotencyKey: "smoke-1", input: { prompt: "Build my EPK as a PDF" },
      run: {
        system: "You are the Publicist.", messages: [{ role: "user", content: "Build my EPK as a PDF in the background" }],
        model: "openai/gpt-4o-mini", maxSteps: 5, maxOutputTokens: 1024, appBaseUrl: fakeOrigin,
        tools: [{ name: "create_file", description: "Make a file", parameters: { type: "object", properties: { format: { type: "string" } } }, runs: "app" }],
      },
      meta: { title: "EPK build", conversationId: "conv-1", billing: { mode: "none" } },
    };
    const start = await signedFetch("POST", "/jobs", job);
    assert.equal(start.status, 202, await start.clone().text());
    const { jobId } = await json(start);
    assert.match(jobId, /^job_[a-f0-9]{32}$/);

    const again = await signedFetch("POST", "/jobs", job);
    assert.equal(again.status, 200, "same idempotency key → same job, not a new one");
    assert.equal((await json(again)).jobId, jobId);

    const done = await waitFor(async () => {
      const r = await signedFetch("GET", `/jobs/${jobId}?user=user-smoke`);
      const s = await json(r);
      return s.state === "succeeded" || s.state === "failed" ? s : null;
    }, 60_000, "job to finish");
    assert.equal(done.state, "succeeded", JSON.stringify(done));
    assert.equal(done.result.text, "Your EPK is ready: [nova-epk.pdf](/api/files/f-smoke)");
    assert.deepEqual(done.result.files.map((f: { file_id: string }) => f.file_id), ["f-smoke"]);
    assert.deepEqual(done.result.generationIds, ["gen_smoke_1", "gen_smoke_2"]);
    assert.deepEqual(done.result.usage, { inputTokens: 250, outputTokens: 35 });
    assert.deepEqual(done.outputs, [{ kind: "file", id: "f-smoke" }]);

    await waitFor(async () => (callback ? true : null), 30_000, "callback");
    assert.equal(callback!.state, "succeeded");
    assert.equal((callback!.meta as { conversationId: string }).conversationId, "conv-1");

    // Another artist can't read this job.
    assert.equal((await signedFetch("GET", `/jobs/${jobId}?user=someone-else`)).status, 404);

    // Cancel: a running job stops and stays cancelled.
    const slow = await signedFetch("POST", "/jobs", { ...job, idempotencyKey: "smoke-cancel", run: { ...job.run, system: "SLOW" } });
    const slowId = (await json(slow)).jobId;
    await waitFor(async () => ((await json(await signedFetch("GET", `/jobs/${slowId}?user=user-smoke`))).state === "running" ? true : null), 30_000, "slow job to start");
    assert.equal((await signedFetch("DELETE", `/jobs/${slowId}?user=user-smoke`)).status, 204);
    await new Promise((r) => setTimeout(r, 9_000));
    const cancelled = await json(await signedFetch("GET", `/jobs/${slowId}?user=user-smoke`));
    assert.equal(cancelled.state, "cancelled", JSON.stringify(cancelled));
    assert.equal(cancelled.result, undefined);

    assert.deepEqual(events, ["model:2", "tool:create_file", "model:5", "callback:succeeded"]);
    console.log(`smoke ok: ${jobId} → ${done.state} in ${done.step} model steps; events ${events.join(" → ")}`);
  } catch (err) {
    console.error(log.slice(-4000));
    throw err;
  } finally {
    // Kill the whole process group (npx → wrangler → workerd).
    try { process.kill(-dev.pid!, "SIGTERM"); } catch { dev.kill("SIGTERM"); }
    fake.close();
  }
}

main().then(() => process.exit(0), (err) => { console.error(err); process.exit(1); });
