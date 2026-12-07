import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PUBLIC_TOOLS, PUBLIC_SKILL_SLUGS, SERVER_VERSION, callPublicTool, getPublicPrompt, handlePublicMcp, listPublicPrompts } from "../lib/mcp/public";
import { DESK_PROMPTS, planRelease, searchTerms } from "../lib/mcp/public-outcomes";
import { EPK_VARIANT_IDS, EPK_VARIANTS } from "../lib/epk/variants";
import { DESKS, DESK_KINDS } from "../lib/desks/config";
import { getSkills } from "../lib/skills/catalog";

function request(body: unknown, headers: Record<string, string> = {}, method = "POST") {
  return new Request("https://www.artispreneur.com/mcp", { method, headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...headers }, ...(method === "POST" ? { body: typeof body === "string" ? body : JSON.stringify(body) } : {}) });
}
const rpc = (method: string, params?: unknown) => ({ jsonrpc: "2.0", id: 1, method, ...(params ? { params } : {}) });
/** Successful tool result: asserts no error and returns structuredContent. */
function sc(r: ReturnType<typeof callPublicTool>): Record<string, any> {
  assert.equal(r.isError, false, r.content[0].text);
  return r.structuredContent as Record<string, any>;
}
/** Minimal JSON Schema check for the subset used by PUBLIC_TOOLS output schemas. */
function conforms(value: unknown, schema: any, path = "$"): string[] {
  const errs: string[] = [];
  const types = schema.type === undefined ? [] : Array.isArray(schema.type) ? schema.type : [schema.type];
  const typeOf = (v: unknown) => v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v;
  const t = typeOf(value);
  if (types.length && !types.some((x: string) => x === t || (x === "number" && t === "integer"))) return [`${path}: expected ${types.join("|")}, got ${t}`];
  if (schema.enum && !schema.enum.includes(value)) errs.push(`${path}: not in enum`);
  if ("const" in schema && schema.const !== value) errs.push(`${path}: const mismatch`);
  if (t === "object" && schema.properties) {
    const o = value as Record<string, unknown>;
    for (const k of schema.required ?? []) if (!(k in o)) errs.push(`${path}.${k}: required`);
    for (const [k, v] of Object.entries(o)) {
      if (schema.properties[k]) errs.push(...conforms(v, schema.properties[k], `${path}.${k}`));
      else if (schema.additionalProperties === false) errs.push(`${path}.${k}: not allowed`);
    }
  }
  if (t === "array" && schema.items) (value as unknown[]).forEach((v, i) => errs.push(...conforms(v, schema.items, `${path}[${i}]`)));
  return errs;
}
const ALL_TOOLS = ["get_pricing", "check_release_readiness", "list_desks", "list_skills", "get_skill", "get_desk_prompt", "plan_release", "find_skills", "get_epk_outline", "royalty_projection_calculator"];
test("ten read-only tools, never account or execution tools", () => {
  assert.deepEqual(PUBLIC_TOOLS.map((t) => t.name), ALL_TOOLS);
  for (const t of PUBLIC_TOOLS) assert.equal(t.annotations.readOnlyHint, true);
  for (const file of ["../lib/mcp/public.ts", "../lib/mcp/public-outcomes.ts", "../lib/epk/variants.ts"]) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /from ["'].*(?:supabase|workforce|agents\/|harness|gpt\/auth|directory|desks\/server|fetch|stripe)/, file);
    assert.doesNotMatch(source, /\bfetch\(|process\.env/, file);
  }
});
test("every public tool keeps a descriptive title and full read-only annotations", async () => {
  const titles = Object.fromEntries(PUBLIC_TOOLS.map((t) => [t.name, (t as { title?: string }).title]));
  assert.deepEqual(titles, {
    royalty_projection_calculator: "Model a royalty scenario",
    get_pricing: "Artispreneur pricing",
    check_release_readiness: "Check music release readiness",
    list_desks: "List artist desks",
    list_skills: "List public artist skills",
    get_skill: "Get artist skill playbook",
    get_desk_prompt: "Get desk starter prompt",
    plan_release: "Plan a music release timeline",
    find_skills: "Find artist skills for a need",
    get_epk_outline: "Get EPK outline for an audience",
  });
  for (const t of PUBLIC_TOOLS) {
    assert.equal(t.annotations.title, t.title, t.name);
    assert.deepEqual(t.annotations, { title: t.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }, t.name);
    assert.deepEqual(t.securitySchemes, [{ type: "noauth" }], t.name);
    assert.equal((t.inputSchema as { additionalProperties?: boolean }).additionalProperties, false, t.name);
  }
  const listed = (await (await handlePublicMcp(request(rpc("tools/list")))).json()).result.tools as { name: string; title?: string; annotations?: { title?: string } }[];
  const expected = new Map(PUBLIC_TOOLS.map((t) => [t.name, (t as { title?: string }).title]));
  assert.equal(listed.length, 10);
  for (const t of listed) {
    assert.equal(t.title, expected.get(t.name), t.name);
    assert.equal(t.annotations?.title, expected.get(t.name), t.name);
  }
});
test("origin allowlist admits only exact first-party client origins", async () => {
  for (const origin of ["https://chatgpt.com", "https://claude.ai", "https://claude.com", "https://www.artispreneur.com"]) {
    assert.equal((await handlePublicMcp(request(rpc("ping"), { Origin: origin, "x-vercel-forwarded-for": "192.0.2.21" }))).status, 200, origin);
  }
  for (const origin of ["https://claude.ai.evil.invalid", "http://claude.ai", "https://evilclaude.ai", "https://sub.claude.com", "https://www.meta.ai", "null"]) {
    assert.equal((await handlePublicMcp(request(rpc("ping"), { Origin: origin, "x-vercel-forwarded-for": "192.0.2.22" }))).status, 403, origin);
  }
});
test("get_pricing returns the 2026-10-28 ladder and no superseded figure", () => {
  const r = callPublicTool("get_pricing", {});
  const out = sc(r);
  const tiers = out.tiers as { slug: string; price: string; billing: string; availability: string }[];
  assert.deepEqual(tiers.map((t) => [t.slug, t.price, t.billing, t.availability]), [
    ["free", "$0", "forever", "available"],
    ["all_access", "$20", "monthly", "available"],
    ["pro", "$200", "monthly", "available"],
    ["label", "$25", "monthly, per seat", "planned"],
  ]);
  assert.equal(out.canonical_page, "/pricing");
  const proTier = (out.tiers as { slug: string; note: string }[]).find((t) => t.slug === "pro");
  assert.match(proTier?.note ?? "", /20x token capacity/);
  const blob = JSON.stringify(out);
  for (const stale of ["$99", "$96.45", "9.99", "annual"]) assert.ok(!blob.includes(stale), stale);
  assert.match(blob, /waitlist only/);
  assert.deepEqual(JSON.parse(r.content[0].text), out);
  assert.equal(callPublicTool("get_pricing", { tier: "all_access" }).isError, true);
});
test("allowlist consists of actual public shop skills; every tool returns real catalog content", () => {
  const catalog = getSkills();
  for (const slug of PUBLIC_SKILL_SLUGS) {
    const actual = catalog.find((s) => s.slug === slug);
    assert.ok(actual, slug);
    const r = sc(callPublicTool("get_skill", { slug }));
    assert.equal(r.playbook, actual.playbook);
    assert.equal(r.execution, "instructions_only");
    assert.match(String(r.outside_app), /No tool executes/);
  }
  const desks = sc(callPublicTool("list_desks", {})).desks as { kind: string; starters: { index: number }[] }[];
  assert.equal(desks.length, 7);
  for (const d of desks) for (const starter of d.starters) assert.ok(sc(callPublicTool("get_desk_prompt", { desk: d.kind, starter_index: starter.index })).prompt);
  const press = sc(callPublicTool("list_skills", { desk: "press" })).skills as { desk: string }[];
  assert.ok(press.length); assert.ok(press.every((s) => s.desk === "press"));
});
test("unknown roles, paths, account fields and invalid indices never return private data", () => {
  for (const slug of ["../../agents", "label-workforce", "__proto__"]) assert.equal(callPublicTool("get_skill", { slug }).isError, true);
  const extra = callPublicTool("get_skill", { slug: "artist-profile", user_id: "victim" });
  assert.equal(extra.isError, true); assert.doesNotMatch(extra.content[0].text, /victim/); assert.deepEqual(Object.keys(extra.structuredContent), ["error", "issues"]);
  assert.equal(callPublicTool("get_desk_prompt", { desk: "press", starter_index: -1 }).isError, true);
  assert.throws(() => callPublicTool("run_desk", {}));
  assert.throws(() => callPublicTool("__proto__", {}));
  assert.equal(callPublicTool("get_desk_prompt", { desk: "press", starter_index: 20 }).isError, true);
});
test("initialize, notification, ping, list and call are valid MCP JSON responses", async () => {
  const init = await handlePublicMcp(request(rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } })));
  const result = await init.json(); assert.equal(result.result.protocolVersion, "2025-06-18");
  assert.equal(init.headers.get("mcp-session-id"), null);
  assert.equal((await handlePublicMcp(request({ jsonrpc: "2.0", method: "notifications/initialized" }))).status, 202);
  assert.deepEqual((await (await handlePublicMcp(request(rpc("ping")))).json()).result, {});
  assert.equal((await (await handlePublicMcp(request(rpc("tools/list")))).json()).result.tools.length, 10);
  const call = await (await handlePublicMcp(request(rpc("tools/call", { name: "get_skill", arguments: { slug: "create-an-epk" } })))).json();
  assert.equal(call.result.structuredContent.slug, "create-an-epk");
  assert.deepEqual(JSON.parse(call.result.content[0].text), call.result.structuredContent);
});
test("transport errors and protocol errors stay explicit", async () => {
  assert.equal((await handlePublicMcp(request("{"))).status, 400);
  assert.equal((await handlePublicMcp(request([]))).status, 400);
  assert.equal((await handlePublicMcp(request(rpc("ping"), { Origin: "https://evil.invalid" }))).status, 403);
  assert.equal((await handlePublicMcp(request(rpc("ping"), { "MCP-Protocol-Version": "invalid" }))).status, 400);
  assert.equal((await handlePublicMcp(request(rpc("ping"), { Accept: "application/json" }))).status, 406);
  assert.equal((await handlePublicMcp(request(rpc("ping"), { "Content-Type": "text/plain" }))).status, 415);
  assert.equal((await handlePublicMcp(request("x".repeat(16385)))).status, 413);
  assert.equal((await handlePublicMcp(request(null, {}, "GET"))).status, 405);
  assert.equal((await handlePublicMcp(request(null, {}, "DELETE"))).status, 405);
  const bad = await (await handlePublicMcp(request(rpc("tools/call", { name: "run_desk" })))).json();
  assert.equal(bad.error.code, -32602);
  const unknown = await (await handlePublicMcp(request(rpc("saveDocument")))).json(); assert.equal(unknown.error.code, -32601);
});
test("bounded rate guard returns 429 on a burst", async () => {
  let last = 0;
  for (let i = 0; i < 61; i++) last = (await handlePublicMcp(request(rpc("ping"), { "x-vercel-forwarded-for": "192.0.2.11" }))).status;
  assert.equal(last, 429);
});
test("every successful tool result conforms to its declared outputSchema", () => {
  const samples: Record<string, unknown[]> = {
    royalty_projection_calculator: [{ streams: ["master", "mechanical", "performance", "soundexchange"].map(id => ({id, monthlyUses: 1000, ratePerUse: 0.01, ownershipPercent: 50})), monthlyGrowthPercent: 10, months: 3 }],
    get_pricing: [{}],
    check_release_readiness: [{ master: "ready", artwork: "missing", metadata: "unknown", rights: "ready", distribution: "ready", promotion: "ready" }],
    list_desks: [{}],
    list_skills: [{}, { desk: "release" }],
    get_skill: PUBLIC_SKILL_SLUGS.map((slug) => ({ slug })),
    get_desk_prompt: [{ desk: "release", starter_index: 0 }],
    plan_release: [{ release_date: "2027-03-05", as_of: "2027-01-01" }, { release_date: "2027-01-05", as_of: "2027-01-01" }],
    find_skills: [{ need: "register my songs for royalties" }, { need: "zzqx nothing" }],
    get_epk_outline: EPK_VARIANT_IDS.map((audience) => ({ audience })),
  };
  for (const tool of PUBLIC_TOOLS) {
    assert.ok(tool.outputSchema, `${tool.name} has outputSchema`);
    assert.ok(samples[tool.name]?.length, `${tool.name} has samples`);
    for (const args of samples[tool.name]) {
      const out = sc(callPublicTool(tool.name, args));
      assert.deepEqual(conforms(out, tool.outputSchema), [], `${tool.name} ${JSON.stringify(args)}`);
    }
  }
});
test("invalid arguments are tool execution errors with field-level, non-echoing feedback", async () => {
  const r = callPublicTool("plan_release", { release_date: "03/05/2027" });
  assert.equal(r.isError, true);
  const body = JSON.parse(r.content[0].text);
  assert.match(body.error, /Invalid arguments for plan_release/);
  assert.deepEqual(body.issues.map((i: { path: string }) => i.path), ["release_date"]);
  const over = JSON.parse(callPublicTool("find_skills", { need: "x".repeat(201) }).content[0].text);
  assert.equal(over.issues[0].path, "need");
  assert.doesNotMatch(JSON.stringify(over), /xxxxxxxx/);
  const viaRpc = await (await handlePublicMcp(request(rpc("tools/call", { name: "get_epk_outline", arguments: { audience: "label" } }), { "x-vercel-forwarded-for": "192.0.2.31" }))).json();
  assert.equal(viaRpc.result.isError, true);
  assert.equal(viaRpc.error, undefined);
});
test("plan_release counts back from the release date using the playbook lead times", () => {
  const p = sc(callPublicTool("plan_release", { release_date: "2027-03-05", as_of: "2027-01-01" }));
  assert.equal(p.days_until_release, 63);
  assert.equal(p.timeline_status, "on_track");
  assert.deepEqual(p.warnings, []);
  const due = Object.fromEntries(p.milestones.map((m: { key: string; due_date: string | null }) => [m.key, m.due_date]));
  assert.equal(due.distributor_upload, "2027-02-05"); // 28 days before
  assert.equal(due.editorial_pitch, "2027-02-26"); // 7 days before
  assert.equal(due.release_day, "2027-03-05");
  assert.equal(due.post_release, "2027-04-04"); // 30 days after
  assert.equal(due.pre_save, null);
  const upload = p.milestones.find((m: { key: string }) => m.key === "distributor_upload");
  assert.match(upload.timing, /no later than 14 days \(2027-02-19\)/);
  for (const m of p.milestones) for (const slug of m.skills) assert.ok(PUBLIC_SKILL_SLUGS.includes(slug), `${m.key} -> ${slug}`);
  assert.match(p.lead_time_basis, /2–4 weeks/);
  assert.match(p.limitations, /nothing is scheduled, saved or submitted/);

  const tight = sc(callPublicTool("plan_release", { release_date: "2027-01-21", as_of: "2027-01-01" }));
  assert.equal(tight.timeline_status, "tight"); assert.equal(tight.warnings.length, 1);
  const risky = sc(callPublicTool("plan_release", { release_date: "2027-01-05", as_of: "2027-01-01" }));
  assert.equal(risky.timeline_status, "at_risk"); assert.equal(risky.warnings.length, 2);
  assert.equal(risky.milestones.find((m: { key: string }) => m.key === "distributor_upload").status, "passed");
  const editorialDue = sc(callPublicTool("plan_release", { release_date: "2027-01-12", as_of: "2027-01-01" })).milestones.find((m: { key: string }) => m.key === "editorial_pitch");
  assert.equal(editorialDue.status, "due_soon");

  for (const [args, msg] of [
    [{ release_date: "2027-02-30", as_of: "2027-01-01" }, /real calendar date/],
    [{ release_date: "2026-12-01", as_of: "2027-01-01" }, /before as_of/],
    [{ release_date: "2030-01-01", as_of: "2027-01-01" }, /two years/],
    [{ release_date: "2027-03-05", as_of: "2027-13-01" }, /as_of/],
  ] as const) {
    const r = callPublicTool("plan_release", args);
    assert.equal(r.isError, true); assert.match(r.content[0].text, msg);
  }
  const today = planRelease({ release_date: "2027-06-01" }, Date.parse("2027-05-01T15:30:00Z"));
  assert.ok(!("error" in today)); assert.equal((today as { as_of: string }).as_of, "2027-05-01");
});
test("find_skills ranks real public skills by need and never returns non-public skills", () => {
  const royalties = sc(callPublicTool("find_skills", { need: "How do I register my songs to collect royalties?" }));
  assert.ok(royalties.results.length >= 1 && royalties.results.length <= 5);
  const slugs = royalties.results.map((r: { slug: string }) => r.slug);
  assert.ok(slugs.some((s: string) => /pro|royalt/.test(s)), slugs.join(","));
  for (const r of royalties.results) {
    assert.ok(PUBLIC_SKILL_SLUGS.includes(r.slug));
    assert.ok(r.matched_terms.length > 0);
    assert.equal(r.starter, getSkills().find((s) => s.slug === r.slug)?.starter);
  }
  const scores = royalties.results.map((r: { score: number }) => r.score);
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
  assert.match(royalties.next_step, /get_skill/);
  const epk = sc(callPublicTool("find_skills", { need: "press kit EPK for bookers", limit: 3 }));
  assert.equal(epk.results[0].slug, "create-an-epk");
  assert.ok(epk.results.length <= 3);
  const press = sc(callPublicTool("find_skills", { need: "write a bio", desk: "press" }));
  assert.ok(press.results.every((r: { desk: string }) => r.desk === "press"));
  const none = sc(callPublicTool("find_skills", { need: "zzqx qwvv" }));
  assert.deepEqual(none.results, []); assert.match(none.next_step, /list_skills/);
  assert.deepEqual(searchTerms("Pitching my songs to the playlists"), ["pitch", "song", "playlist"]);
  assert.equal(callPublicTool("find_skills", { need: "ab" }).isError, true);
  assert.equal(callPublicTool("find_skills", { need: "epk", limit: 11 }).isError, true);
});
test("get_epk_outline returns the in-app EPK variant spec plus a [CONFIRM] scaffold", () => {
  for (const audience of EPK_VARIANT_IDS) {
    const o = sc(callPublicTool("get_epk_outline", { audience }));
    const spec = EPK_VARIANTS[audience];
    assert.deepEqual(o.ordered_sections, [...spec.ordered_sections]);
    assert.deepEqual(o.required_content, [...spec.required_content]);
    assert.equal(o.cta, spec.cta);
    for (const section of spec.ordered_sections) assert.ok(o.scaffold_markdown.includes(`## ${section}`), section);
    assert.match(o.scaffold_markdown, /\[CONFIRM: artist name\]/);
    assert.doesNotMatch(o.scaffold_markdown, /\d{3,}/); // no invented figures
    assert.deepEqual(o.bio_word_targets, { short: 50, standard: 150, long: 300 });
    assert.deepEqual(o.storyline_beats.map((b: { beat: string }) => b.beat), ["Origin", "Contrast", "Proof", "Mission"]);
    assert.ok(o.claims_needing_sources.includes("stream count"));
    for (const slug of o.related_skills) assert.ok(PUBLIC_SKILL_SLUGS.includes(slug));
  }
  assert.equal(callPublicTool("get_epk_outline", { audience: "label" }).isError, true);
});
test("prompts capability exposes every desk starter verbatim", async () => {
  const init = await (await handlePublicMcp(request(rpc("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "t", version: "1" } }), { "x-vercel-forwarded-for": "192.0.2.41" }))).json();
  assert.deepEqual(init.result.capabilities, { tools: { listChanged: false }, prompts: { listChanged: false } });
  assert.equal(init.result.serverInfo.version, SERVER_VERSION);
  const total = DESK_KINDS.reduce((n, k) => n + DESKS[k].starters.length, 0);
  const listed = (await (await handlePublicMcp(request(rpc("prompts/list"), { "x-vercel-forwarded-for": "192.0.2.41" }))).json()).result.prompts;
  assert.equal(listed.length, total);
  assert.deepEqual(listed, listPublicPrompts());
  assert.equal(new Set(listed.map((p: { name: string }) => p.name)).size, total);
  for (const p of DESK_PROMPTS) {
    const got = getPublicPrompt(p.name);
    assert.ok(got);
    assert.equal(got.messages[0].role, "user");
    assert.ok(got.messages[0].content.text.startsWith(DESKS[p.desk].starters[p.index].prompt));
  }
  const viaRpc = await (await handlePublicMcp(request(rpc("prompts/get", { name: "release-plan-my-next-release" }), { "x-vercel-forwarded-for": "192.0.2.41" }))).json();
  assert.match(viaRpc.result.messages[0].content.text, /release rollout plan/);
  const missing = await (await handlePublicMcp(request(rpc("prompts/get", { name: "nope" }), { "x-vercel-forwarded-for": "192.0.2.41" }))).json();
  assert.equal(missing.error.code, -32602);
  const cursor = await (await handlePublicMcp(request(rpc("prompts/list", { cursor: "x" }), { "x-vercel-forwarded-for": "192.0.2.41" }))).json();
  assert.equal(cursor.error.code, -32602);
});
test("ChatGPT plugin review cases reference real tools and match live tool output", () => {
  const manifest = JSON.parse(readFileSync(new URL("../chatgpt-plugin/plugin.json", import.meta.url), "utf8"));
  const cases = manifest.extensions["com.openai"].review.test_cases;
  assert.equal(cases.positive.length, 5); assert.equal(cases.negative.length, 3);
  // D8 (WS4 v2 manifest): positive review cases may now trigger account and
  // render tools, so the allowed surface is the full 17-tool v2 surface (9
  // public + 6 account + 2 render), not just the 9 public tools. The
  // account/render names are literals here because this suite runs under
  // plain tsx and cannot import the server-only account module;
  // tests/mcp-unified.test.ts pins the same 17 names against the live
  // tools/list response.
  const names = new Set([...PUBLIC_TOOLS.map((t) => t.name), "whoami", "search_directory", "list_contacts", "add_contact", "list_catalog", "list_deliverables", "render_release_checklist", "render_epk_outline"]);
  for (const c of cases.positive) for (const t of c.tools_triggered.split(",").map((x: string) => x.trim())) assert.ok(names.has(t), t);
  const royalties = sc(callPublicTool("find_skills", { need: "How do I register my songs so I can collect royalties?" }));
  assert.equal(royalties.results[0].slug, "register-tracks-with-pro");
  assert.equal(sc(callPublicTool("find_skills", { need: "set up an LLC for my music business" })).results[0].slug, "create-llc");
  const plan = sc(callPublicTool("plan_release", { release_date: "2027-03-05", as_of: "2027-01-01" }));
  const planCase = cases.positive.find((c: { tools_triggered: string }) => c.tools_triggered === "plan_release");
  for (const m of plan.milestones) if (["distributor_upload", "editorial_pitch", "release_day", "post_release"].includes(m.key)) assert.ok(planCase.expected_behavior.includes(m.due_date), m.key);
  const booking = sc(callPublicTool("get_epk_outline", { audience: "booking" }));
  assert.ok(booking.ordered_sections.length > 0);
});
test("unexpected fields are rejected without echoing their names or values", () => {
  const r = callPublicTool("find_skills", { need: "epk", password: "hunter2" });
  assert.equal(r.isError, true);
  assert.doesNotMatch(JSON.stringify(r), /password|hunter2/);
});
test("developers page tells Claude to use the public MCP URL without sign-in, and keeps account MCP as a separate OAuth option", () => {
  const src = readFileSync(new URL("../app/(marketing)/developers/page.tsx", import.meta.url), "utf8");
  // D1 (WS4 unified-endpoint copy): the ENDPOINTS names and SectionHeading
  // sub now describe one unified endpoint. Only these 3 pins changed; every
  // other pin in this test (Claude/Cursor steps) is byte-identical.
  assert.match(src, /name: "Unified MCP \(no sign-in for public tools\)", url: `\$\{SITE\}\/mcp`/);
  assert.match(src, /name: "Account MCP \(separate OAuth endpoint\)", url: `\$\{SITE\}\/mcp\/account`/);
  const claude = src.match(/name: "Claude, Claude Cowork and Claude Code", steps: `([^`]+)`/)?.[1] ?? "";
  assert.ok(claude, "Claude client steps missing");
  assert.match(claude, /paste \$\{SITE\}\/mcp → Connect/);
  assert.doesNotMatch(claude, /paste \$\{SITE\}\/mcp\/account/);
  assert.match(claude, /No Artispreneur account or sign-in is required/);
  assert.match(claude, /claude mcp add --transport http artispreneur \$\{SITE\}\/mcp/);
  assert.match(claude, /add \$\{SITE\}\/mcp\/account instead and sign in with OAuth/);
  assert.match(src, /Start with the one MCP endpoint at \$\{SITE\}\/mcp/);
  const cursor = src.match(/name: "Cursor, Windsurf, Codex", steps: `([^`]+)`/)?.[1] ?? "";
  assert.match(cursor, /\$\{SITE\}\/mcp\/account/);
  assert.doesNotMatch(src, /name: "Claude and Claude Cowork", steps: `[^`]*paste \$\{SITE\}\/mcp\/account/);
});

test("canonical PRO skill aliases stay inside the public allowlist and remain instructions only", () => {
 for (const [alias, slug] of Object.entries({ "pro-health-check": "royalty-readiness", "pro-membership-setup": "register-with-pro", "pro-track-registration": "register-tracks-with-pro", "unclaimed-royalty-recovery": "claim-tracks-with-pro" })) { const out=sc(callPublicTool("get_skill",{slug:alias})); assert.equal(out.slug,slug); assert.equal(out.execution,"instructions_only"); }
});
test("royalty calculator computes an actual scenario and rejects duplicate streams", () => {
 const streams=["master","mechanical","performance","soundexchange"].map(id=>({id,monthlyUses:1000,ratePerUse:0.01,ownershipPercent:50}));
 const a={streams,monthlyGrowthPercent:10,months:3};const p=sc(callPublicTool("royalty_projection_calculator",a));assert.ok(Math.abs(p.total-66.2)<1e-8);assert.equal(p.monthly[0].amount,20);assert.match(p.limitations,/not a royalty statement/);
 streams[0].id="mechanical";assert.equal(callPublicTool("royalty_projection_calculator",a).isError,true);
});
