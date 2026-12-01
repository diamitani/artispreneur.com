/**
 * End-to-end smoke test on the real Workers runtime (workerd via `wrangler dev`)
 * with a local mock AI Gateway. Exercises: ticket auth, the Durable Object's
 * SQLite state, the run engine, approval, replay protection.
 *
 *   npm run smoke
 *
 * The mock gateway returns a canned draft; this proves the plumbing, not the
 * model. Use `npm run evals:live` for real-model quality.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { signTicket, type TicketScope } from "../src/core/ticket";
import { CF_ROOT } from "./lib/pkg";

const SECRET = "smoke-secret-not-real";
const GATEWAY_PORT = 8799;
const WORKER_PORT = 8788;
const DRAFT = "Luna Ray is an alt-R&B artist from Chicago. Her debut EP, Night Shift, came out in 2025.\n\nNext action: confirm these facts.";
const FACTS = "Artist name: Luna Ray. Genre: alt-R&B. From Chicago. Debut EP 'Night Shift' (2025).";

const seen: { url: string; headers: Record<string, string | string[] | undefined>; body: { model: string; messages: { role: string; content: string }[] } }[] = [];
const gateway = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    seen.push({ url: req.url ?? "", headers: req.headers, body: JSON.parse(raw) });
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ choices: [{ message: { content: DRAFT } }], usage: { prompt_tokens: 11, completion_tokens: 22 } }));
  });
});

const devVars = join(CF_ROOT, ".dev.vars");
writeFileSync(devVars, `MODEL_PROVIDER=cloudflare\nCF_AIG_TOKEN=mock-token\nAGENTS_TICKET_SECRET=${SECRET}\nCF_ACCOUNT_ID=acct123\nAI_GATEWAY_BASE_URL=http://127.0.0.1:${GATEWAY_PORT}\n`);

let failures = 0;
const check = (name: string, ok: boolean, detail = "") => { console.log(`${ok ? "✓" : "✗"} ${name}${ok ? "" : ` ${detail}`}`); if (!ok) failures++; };

async function ticket(agent: string, artistId: string, scope: TicketScope, subject: string, nonce = crypto.randomUUID(), ttl = 120) {
  return signTicket(SECRET, { agent, artistId, scope, subject, exp: Math.floor(Date.now() / 1000) + ttl, nonce });
}
const base = `http://127.0.0.1:${WORKER_PORT}`;
async function call(method: string, path: string, t: string | null, body?: unknown) {
  const res = await fetch(base + path, { method, headers: { "content-type": "application/json", ...(t ? { "x-artispreneur-ticket": t } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, json: (await res.json()) as Record<string, any> };
}

await new Promise<void>((r) => gateway.listen(GATEWAY_PORT, "127.0.0.1", r));
// detached: wrangler spawns workerd as a grandchild; killing the whole process group stops both.
const wrangler = spawn(join(CF_ROOT, "node_modules", ".bin", "wrangler"), ["dev", "--port", String(WORKER_PORT), "--local"], { cwd: CF_ROOT, stdio: ["ignore", "pipe", "pipe"], detached: true });
let log = "";
wrangler.stdout.on("data", (d) => (log += d));
wrangler.stderr.on("data", (d) => (log += d));
const stop = async () => {
  const exited = new Promise<void>((r) => wrangler.once("exit", () => r()));
  try { process.kill(-wrangler.pid!, "SIGTERM"); } catch { /* already gone */ }
  await Promise.race([exited, new Promise((r) => setTimeout(r, 4000))]);
  // make sure nothing is left holding the port even if wrangler ignores SIGTERM.
  try { process.kill(-wrangler.pid!, "SIGKILL"); } catch { /* already gone */ }
  gateway.close();
  rmSync(devVars, { force: true });
};

try {
  for (let i = 0; i < 120 && !log.includes("Ready on"); i++) await new Promise((r) => setTimeout(r, 500));
  if (!log.includes("Ready on")) throw new Error(`wrangler dev did not start:\n${log.slice(-1500)}`);

  const health = await call("GET", "/healthz", null);
  check("healthz reports 58 agents and configured", health.json.agents === 58 && health.json.configured === true, JSON.stringify(health.json));

  const slug = "booking-manager";
  const noTicket = await call("POST", `/v1/agents/${slug}/runs`, null, { skill: "booking-outreach", facts: FACTS });
  check("no ticket -> 401", noTicket.status === 401 && noTicket.json.error === "ticket_missing", JSON.stringify(noTicket));

  const wrongAgent = await call("POST", `/v1/agents/${slug}/runs`, await ticket("pr-manager", "artist-1", "run", "booking-outreach"), { skill: "booking-outreach", facts: FACTS });
  check("ticket for another agent -> 401", wrongAgent.status === 401 && wrongAgent.json.error === "ticket_wrong_agent");

  const expired = await call("POST", `/v1/agents/${slug}/runs`, await ticket(slug, "artist-1", "run", "booking-outreach", undefined, -10), { skill: "booking-outreach", facts: FACTS });
  check("expired ticket -> 401", expired.status === 401 && expired.json.error === "ticket_expired");

  const noFacts = await call("POST", `/v1/agents/${slug}/runs`, await ticket(slug, "artist-1", "run", "booking-outreach"), { skill: "booking-outreach", facts: " " });
  check("no facts -> 422 and no model call", noFacts.status === 422 && seen.length === 0, JSON.stringify(noFacts));

  const blocked = await call("POST", `/v1/agents/${slug}/runs`, await ticket(slug, "artist-1", "run", "directory-search"), { skill: "directory-search", facts: FACTS });
  check("needs-tools skill -> 501 and no model call", blocked.status === 501 && blocked.json.error === "skill_not_ready" && seen.length === 0, JSON.stringify(blocked));

  const nonce = crypto.randomUUID();
  const run = await call("POST", `/v1/agents/${slug}/runs`, await ticket(slug, "artist-1", "run", "booking-outreach", nonce), { skill: "booking-outreach", goal: "Pitch a Chicago venue.", facts: FACTS });
  check("run -> 201 draft_pending_review", run.status === 201 && run.json.status === "draft_pending_review", JSON.stringify(run));
  check("receipt is incomplete before approval", run.json.receipt?.complete === false);
  check("gateway got compat URL, metadata and no artist data in metadata", seen.length === 1 && seen[0].url === "/v1/acct123/artispreneur-agents/compat/chat/completions"
    && seen[0].headers["cf-aig-authorization"] === "Bearer mock-token"
    && !String(seen[0].headers["cf-aig-metadata"]).includes("Luna")
    && JSON.parse(String(seen[0].headers["cf-aig-metadata"])).agent === slug, JSON.stringify(seen[0]?.headers));
  check("system prompt has covenant + playbook; user prompt has facts in container", seen[0].body.messages[0].content.includes("Covenant — Booking Manager")
    && seen[0].body.messages[1].content.includes("<artist_facts>") && seen[0].body.messages[1].content.includes("Luna Ray"));

  const replay = await call("POST", `/v1/agents/${slug}/runs`, await ticket(slug, "artist-1", "run", "booking-outreach", nonce), { skill: "booking-outreach", facts: FACTS });
  check("replayed nonce -> 409 and no second model call", replay.status === 409 && replay.json.error === "ticket_replayed" && seen.length === 1, JSON.stringify(replay));

  const runId = run.json.run_id as string;
  const read = await call("GET", `/v1/agents/${slug}/runs/${runId}`, await ticket(slug, "artist-1", "read", runId));
  check("read returns the stored run (Durable Object SQLite)", read.status === 200 && read.json.draft === DRAFT, JSON.stringify(read));

  const otherArtist = await call("GET", `/v1/agents/${slug}/runs/${runId}`, await ticket(slug, "artist-2", "read", runId));
  check("another artist cannot read it (isolated Durable Object)", otherArtist.status === 404, JSON.stringify(otherArtist));

  const approve = await call("POST", `/v1/agents/${slug}/runs/${runId}/approve`, await ticket(slug, "artist-1", "approve", runId));
  check("approve -> approved and receipt complete", approve.status === 200 && approve.json.status === "approved" && approve.json.receipt.complete === true, JSON.stringify(approve));

  const again = await call("POST", `/v1/agents/${slug}/runs/${runId}/approve`, await ticket(slug, "artist-1", "approve", runId));
  check("approving twice -> 409", again.status === 409 && again.json.error === "not_approvable");

  const unknown = await call("POST", `/v1/agents/nope/runs`, await ticket("nope", "artist-1", "run", "x"), { skill: "x", facts: FACTS });
  check("unknown agent -> 404", unknown.status === 404 && unknown.json.error === "unknown_agent");

  const violations = log.split("\n").filter((l) => l.includes("agent.contract.violation"));
  check("no observability contract violations in Workers logs", violations.length === 0, violations.join("\n"));
  check("run events reached Workers logs without artist text", log.includes("agent.run.completed") && !log.includes("Night Shift"));
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  failures++;
} finally {
  await stop();
}
console.log(failures ? `✗ smoke failed (${failures})` : "✓ smoke passed");
process.exit(failures ? 1 : 0);
