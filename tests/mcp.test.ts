import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PUBLIC_TOOLS, PUBLIC_SKILL_SLUGS, callPublicTool, handlePublicMcp } from "../lib/mcp/public";
import { getSkills } from "../lib/skills/catalog";

function request(body: unknown, headers: Record<string, string> = {}, method = "POST") {
  return new Request("https://www.artispreneur.com/mcp", { method, headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...headers }, ...(method === "POST" ? { body: typeof body === "string" ? body : JSON.stringify(body) } : {}) });
}
const rpc = (method: string, params?: unknown) => ({ jsonrpc: "2.0", id: 1, method, ...(params ? { params } : {}) });
test("six read-only tools, never account or execution tools", () => {
  assert.deepEqual(PUBLIC_TOOLS.map((t) => t.name), ["get_pricing", "check_release_readiness", "list_desks", "list_skills", "get_skill", "get_desk_prompt"]);
  for (const t of PUBLIC_TOOLS) assert.equal(t.annotations.readOnlyHint, true);
  const source = readFileSync(new URL("../lib/mcp/public.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /from ["'].*(?:supabase|workforce|agents\/|harness|gpt\/auth)/);
});
test("every public tool keeps a descriptive title and full read-only annotations", async () => {
  const titles = Object.fromEntries(PUBLIC_TOOLS.map((t) => [t.name, (t as { title?: string }).title]));
  assert.deepEqual(titles, {
    get_pricing: "Artispreneur pricing",
    check_release_readiness: "Check music release readiness",
    list_desks: "List artist desks",
    list_skills: "List public artist skills",
    get_skill: "Get artist skill playbook",
    get_desk_prompt: "Get desk starter prompt",
  });
  for (const t of PUBLIC_TOOLS) {
    assert.deepEqual(t.annotations, { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }, t.name);
    assert.deepEqual(t.securitySchemes, [{ type: "noauth" }], t.name);
    assert.equal((t.inputSchema as { additionalProperties?: boolean }).additionalProperties, false, t.name);
  }
  const listed = (await (await handlePublicMcp(request(rpc("tools/list")))).json()).result.tools as { name: string; title?: string }[];
  const expected = new Map(PUBLIC_TOOLS.map((t) => [t.name, (t as { title?: string }).title]));
  assert.equal(listed.length, 6);
  for (const t of listed) assert.equal(t.title, expected.get(t.name), t.name);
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
  assert.equal(r.isError, false);
  const tiers = r.structuredContent.tiers as { slug: string; price: string; billing: string; availability: string }[];
  assert.deepEqual(tiers.map((t) => [t.slug, t.price, t.billing, t.availability]), [
    ["free", "$0", "forever", "available"],
    ["all_access", "$20", "monthly", "available"],
    ["pro", "$200", "monthly", "available"],
    ["label", "$25", "monthly, per seat", "planned"],
  ]);
  assert.equal(r.structuredContent.canonical_page, "/pricing");
  const proTier = (r.structuredContent.tiers as { slug: string; note: string }[]).find((t) => t.slug === "pro");
  assert.match(proTier?.note ?? "", /20x token capacity/);
  const blob = JSON.stringify(r.structuredContent);
  for (const stale of ["$99", "$96.45", "9.99", "annual"]) assert.ok(!blob.includes(stale), stale);
  assert.match(blob, /waitlist only/);
  assert.deepEqual(JSON.parse(r.content[0].text), r.structuredContent);
  assert.throws(() => callPublicTool("get_pricing", { tier: "all_access" }));
});
test("allowlist consists of actual public shop skills; every tool returns real catalog content", () => {
  const catalog = getSkills();
  for (const slug of PUBLIC_SKILL_SLUGS) {
    const actual = catalog.find((s) => s.slug === slug);
    assert.ok(actual, slug);
    const r = callPublicTool("get_skill", { slug });
    assert.equal(r.structuredContent.playbook, actual.playbook);
    assert.equal(r.structuredContent.execution, "instructions_only");
    assert.match(String(r.structuredContent.outside_app), /No tool executes/);
  }
  const desks = callPublicTool("list_desks", {}).structuredContent.desks as { kind: string; starters: { index: number }[] }[];
  assert.equal(desks.length, 7);
  for (const d of desks) for (const starter of d.starters) assert.ok(callPublicTool("get_desk_prompt", { desk: d.kind, starter_index: starter.index }).structuredContent.prompt);
  const press = callPublicTool("list_skills", { desk: "press" }).structuredContent.skills as { desk: string }[];
  assert.ok(press.length); assert.ok(press.every((s) => s.desk === "press"));
});
test("unknown roles, paths, account fields and invalid indices never return private data", () => {
  for (const slug of ["../../agents", "label-workforce", "__proto__"]) assert.equal(callPublicTool("get_skill", { slug }).isError, true);
  assert.throws(() => callPublicTool("get_skill", { slug: "artist-profile", user_id: "victim" }));
  assert.throws(() => callPublicTool("get_desk_prompt", { desk: "press", starter_index: -1 }));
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
  assert.equal((await (await handlePublicMcp(request(rpc("tools/list")))).json()).result.tools.length, 6);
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
