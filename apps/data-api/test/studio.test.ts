/** Agent Studio: the rebuilt agents, sign-in, access gate, review queue. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import assert from "node:assert/strict";
import { test } from "node:test";
import { HUMAN_REVIEW_CRITERION } from "@/lib/rostr/pal";
import { compile, render, sanitize, UNVERIFIED_COUNT, validate, LABEL_RENAMES } from "../scripts/build-studio-agents";
import { getSkills } from "@/lib/skills/catalog";
import { createStudioApi, DEV_USER } from "../src/studio/api";
import { getStudioAgent, STUDIO_AGENTS } from "../src/studio/catalog";
import { authorizeAgentRoute } from "../src/studio/gate";
import { buildSystemPrompt, OPERATING_RULES, skillEntries } from "../src/studio/prompt";
import { approvedPath, artistSources, createReview, decideReview, isDeliverablePath } from "../src/studio/review";
import { agentInstanceName, MAX_TOKEN_SECONDS, parseInstanceName, signStudioToken, verifyStudioToken } from "../src/studio/session";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const SECRET = "test-secret-0123456789abcdef0123456789abcdef";
const USER = "3f0c9a52-6d8e-4a39-9a51-6b8f1f1d2c10";
const now = () => Math.floor(Date.now() / 1000);

// ------------------------------------------------------------- rebuild

test("all 54 agents are rebuilt to one standard and the committed file is fresh", () => {
  const { agents, problems } = compile();
  assert.deepEqual(problems, []);
  assert.equal(agents.length, 54);
  assert.equal(agents.filter((a) => a.team === "artist").length, 12);
  assert.equal(agents.filter((a) => a.team === "label").length, 42);
  const generated = readFileSync(join(import.meta.dirname, "..", "src", "studio", "agents.generated.ts"), "utf8");
  assert.equal(generated, render(agents), "run npm run studio:build");
  assert.equal(STUDIO_AGENTS.length, 54);
});

test("every skill in the public guide is reachable by at least one Studio agent", () => {
  const reachable = new Set(STUDIO_AGENTS.flatMap((a) => a.skills.map((s) => s.name)));
  const orphaned = getSkills().map((s) => s.slug).filter((slug) => !reachable.has(slug));
  assert.deepEqual(orphaned, [], "attach these in the owning agent's AGENT.md under '## Skills owned'");
});

test("every agent has a soul, skills, and hand-offs that resolve", () => {
  const slugs = new Set(STUDIO_AGENTS.map((a) => a.slug));
  for (const a of STUDIO_AGENTS) {
    assert.ok(a.soul.length > 200, a.slug);
    assert.ok(a.skills.length > 0, a.slug);
    for (const h of a.handoffs) assert.ok(slugs.has(h.to), `${a.slug} → ${h.to}`);
    if (a.reportsTo) assert.ok(slugs.has(a.reportsTo), `${a.slug} reports to ${a.reportsTo}`);
    for (const s of a.skills) assert.match(s.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
  assert.ok(getStudioAgent("label-distribution-manager"), "label slug renamed to avoid the collision");
  assert.equal(getStudioAgent("distribution-manager")?.team, "artist");
  assert.equal(LABEL_RENAMES["distribution-manager"], "label-distribution-manager");
});

test("unverified directory counts never reach an agent", () => {
  assert.equal(sanitize("from the 41k directory, matching rooms"), "from the Artispreneur directory, matching rooms");
  assert.equal(sanitize("search 41,810 verified listings"), "search verified listings");
  for (const a of STUDIO_AGENTS) {
    for (const text of [a.soul, a.mission, a.tagline, a.operating, ...a.skills.map((s) => s.body)]) {
      assert.doesNotMatch(text, UNVERIFIED_COUNT, a.slug);
    }
  }
  const broken = { ...STUDIO_AGENTS[0], handoffs: [{ to: "ghost-agent", when: "x" }] };
  assert.ok(validate([broken as any]).some((p) => p.includes("ghost-agent")), "validator catches a broken hand-off");
});

// --------------------------------------------------------------- prompt

test("every agent's prompt carries the standard operating rules and honest capabilities", () => {
  const nameOf = (s: string) => getStudioAgent(s)?.name;
  const bm = getStudioAgent("booking-manager")!;
  const off = buildSystemPrompt(bm, { files: true, shell: false, data: false, handoffs: true }, nameOf);
  assert.ok(off.includes(OPERATING_RULES));
  assert.ok(off.includes("# You are Booking Manager"));
  assert.match(off, /Shell: not switched on/);
  assert.match(off, /directory is not connected/);
  assert.match(off, /Artispreneur EPK Agent \(`epk-builder`\)/);
  const on = buildSystemPrompt(bm, { files: true, shell: true, data: true, handoffs: true }, nameOf);
  assert.match(on, /exec` runs a sandboxed shell/);
  assert.match(on, /Contact emails and phones are never included/);
  for (const a of STUDIO_AGENTS) {
    for (const e of skillEntries(a)) {
      assert.ok(e.description.length <= 1024 && e.description.length > 0);
      assert.match(e.body, /submit_for_review/);
    }
  }
});

// -------------------------------------------------------------- session

test("tokens: sign/verify, and every way a token must fail", async () => {
  const good = await signStudioToken({ sub: USER, tier: "all_access", exp: now() + 600 }, SECRET);
  const ok = await verifyStudioToken(good, SECRET);
  assert.equal(ok.ok, true);
  const fail = async (token: string | null, secret = SECRET) => {
    const r = await verifyStudioToken(token, secret);
    return r.ok ? "ok" : r.reason;
  };
  assert.equal(await fail(null), "missing_token");
  const unconfigured = await verifyStudioToken(good, undefined);
  assert.equal(unconfigured.ok ? "ok" : unconfigured.reason, "studio_not_configured");
  assert.equal(await fail(good, "x".repeat(40)), "bad_signature");
  assert.equal(await fail(good.slice(0, -2) + "AA"), "bad_signature");
  assert.equal(await fail("v1.garbage"), "malformed_token");
  assert.equal(await fail(await signStudioToken({ sub: USER, tier: "all_access", exp: now() - 1 }, SECRET)), "expired");
  assert.equal(await fail(await signStudioToken({ sub: USER, tier: "free" as any, exp: now() + 60 }, SECRET)), "plan_not_eligible");
  assert.equal(await fail(await signStudioToken({ sub: USER, tier: "pro", exp: now() + MAX_TOKEN_SECONDS + 60 }, SECRET)), "lifetime_too_long");
  assert.equal(await fail(await signStudioToken({ sub: "bad sub!", tier: "pro", exp: now() + 60 }, SECRET)), "bad_subject");
  await assert.rejects(() => signStudioToken({ sub: USER, tier: "pro", exp: now() + 60 }, "short"));
  // A tampered payload (tier upgraded) fails the signature.
  const [v, body, sig] = good.split(".");
  const claims = JSON.parse(Buffer.from(body, "base64url").toString());
  const forged = Buffer.from(JSON.stringify({ ...claims, tier: "pro" })).toString("base64url");
  assert.equal(await fail(`${v}.${forged}.${sig}`), "bad_signature");
});

test("instance names bind an agent to one artist", () => {
  assert.equal(agentInstanceName(USER, "publicist"), `${USER}.publicist`);
  assert.deepEqual(parseInstanceName(`${USER}.publicist`), { sub: USER, slug: "publicist" });
  assert.equal(parseInstanceName("publicist"), null);
  assert.equal(parseInstanceName(`${USER}.Bad_Slug`), null);
});

// ----------------------------------------------------------------- gate

test("the gate: only your own Studio agents, only with a valid token", async () => {
  const token = await signStudioToken({ sub: USER, tier: "pro", exp: now() + 600 }, SECRET);
  const req = (t?: string) => new Request(`https://x/agents/studio-agent/x${t ? `?token=${t}` : ""}`);
  const status = async (r: Response | void) => (r ? r.status : 200);
  assert.equal(await status(await authorizeAgentRoute(req(token), { className: "StudioAgent", name: `${USER}.publicist` }, SECRET)), 200);
  assert.equal(await status(await authorizeAgentRoute(req(), { className: "StudioAgent", name: `${USER}.publicist` }, SECRET)), 401);
  assert.equal(await status(await authorizeAgentRoute(req(token), { className: "StudioAgent", name: `other-user-123.publicist` }, SECRET)), 403);
  assert.equal(await status(await authorizeAgentRoute(req(token), { className: "StudioAgent", name: `${USER}.not-an-agent` }, SECRET)), 404);
  assert.equal(await status(await authorizeAgentRoute(req(token), { className: "SkillRunAgent", name: `${USER}.publicist` }, SECRET)), 404);
  assert.equal(await status(await authorizeAgentRoute(req(token), { className: "RateLimiter", name: "x" }, SECRET)), 404);
  assert.equal(await status(await authorizeAgentRoute(req(token), { className: "StudioAgent", name: `${USER}.publicist` }, undefined)), 503);
  const bearer = new Request("https://x/agents/studio-agent/x", { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(await status(await authorizeAgentRoute(bearer, { className: "StudioAgent", name: `${USER}.publicist` }, SECRET)), 200);
});

// --------------------------------------------------------------- review

test("review queue: code checks the draft against the artist's facts; approval completes it", () => {
  const sources = artistSources("Artist name: Juniper Vale\nCity: Chicago", ["I play indie folk."]);
  const invented = createReview({ id: "r1", path: "/workspace/deliverables/pitch.md", title: "Pitch", summary: "s", agent: "booking-manager", content: "Juniper Vale from Chicago drew 500 people last month.", sources });
  const failed = invented.checks.filter((c) => c.state === "failed");
  assert.equal(failed.length, 1);
  assert.match(failed[0].rejectionReason ?? "", /500/);
  assert.equal(invented.receipt.complete, false);
  const approvedAnyway = decideReview(invented, "approve", USER, null);
  assert.equal(approvedAnyway.status, "approved");
  assert.equal(approvedAnyway.receipt.complete, false, "a flagged draft never reads complete, even when approved");

  const clean = createReview({ id: "r2", path: "/workspace/deliverables/pitch.md", title: "Pitch", summary: "s", agent: "booking-manager", content: "Juniper Vale is an indie folk artist from Chicago.", sources });
  assert.equal(clean.receipt.complete, false, "never complete before the artist approves");
  assert.deepEqual(clean.receipt.unverified, [HUMAN_REVIEW_CRITERION]);
  const ok = decideReview(clean, "approve", USER, null);
  assert.equal(ok.receipt.complete, true);
  assert.throws(() => decideReview(ok, "approve", USER, null), /already approved/);
  const changes = decideReview(clean, "request_changes", USER, "Shorter please");
  assert.equal(changes.status, "changes_requested");
  assert.equal(changes.receipt.complete, false);
});

test("deliverable paths stay inside deliverables/", () => {
  assert.equal(isDeliverablePath("/workspace/deliverables/pitch.md"), true);
  assert.equal(isDeliverablePath("/workspace/deliverables/../profile/facts.md"), false);
  assert.equal(isDeliverablePath("/workspace/notes/pitch.md"), false);
  assert.equal(isDeliverablePath("/workspace/deliverables/script.exe"), false);
  assert.equal(approvedPath("/workspace/deliverables/a/b.md"), "/workspace/approved/a/b.md");
});

// ------------------------------------------------------------ studio API

test("studio API: catalog is public, /me needs a token, dev sign-in only in dev mode", async () => {
  const base = { secret: SECRET, modelReady: false, shell: false, data: false, model: "m" };
  const prod = createStudioApi({ ...base, devMode: false });
  const catalog = await (await prod.request("/catalog")).json<any>();
  assert.equal(catalog.agents.length, 54);
  assert.equal(catalog.agents[0].soul, undefined, "souls are not sent to the browser catalog");
  assert.equal((await prod.request("/me")).status, 401);
  assert.equal((await prod.request("/dev-session", { method: "POST" })).status, 404);

  const dev = createStudioApi({ ...base, devMode: true });
  const { token } = await (await dev.request("/dev-session", { method: "POST" })).json<any>();
  const me = await (await dev.request(`/me?token=${token}`)).json<any>();
  assert.equal(me.user.id, DEV_USER);
  assert.equal(me.server.modelReady, false);
  assert.equal((await createStudioApi({ ...base, secret: undefined, devMode: true }).request("/dev-session", { method: "POST" })).status, 404);
});
