/**
 * Unified MCP endpoint tests (ChatGPT whole-application sprint, WS5).
 *
 * Run with the react-server condition, like tests/mcp-account.test.ts:
 *   npx tsx --conditions=react-server --test tests/mcp-unified.test.ts
 * Plain tsx fails at import: lib/mcp/unified.ts pulls in lib/mcp/account.ts,
 * which imports "server-only". The coordinator should add this file to the
 * react-server group in the package.json test script at integration.
 *
 * No mocks of the handlers under test: every assertion below goes through
 * handleUnifiedMcp / handleAccountMcp or reads the real tool definitions.
 * The only stubbed boundary is the one the existing suites already stub:
 * Supabase env absence, so bearer verification fails closed to anonymous
 * with no network call. Authenticated execution of account tools with a
 * real Supabase token is NOT covered here and is a pre-submission tap (see
 * the whoami test and WS5-report.md); no test-only auth backdoor exists.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EPK_OUTLINE_WIDGET_URI, RELEASE_CHECKLIST_WIDGET_URI, UNIFIED_INSTRUCTIONS, UNIFIED_TOOLS, handleUnifiedMcp } from "../lib/mcp/unified";
import { SERVER_VERSION } from "../lib/mcp/public";
import { handleAccountMcp, resourceMetadataUrl } from "../lib/mcp/account";
import { protectedResourceMetadata } from "../lib/mcp/oauth";
import { servesProtectedResourceMetadata } from "../lib/mcp/account-path";
import { DOMAIN, EPK_OUTLINE_WIDGET_URI as WIDGET_EPK_URI, RELEASE_CHECKLIST_WIDGET_URI as WIDGET_RELEASE_URI, WIDGET_MIME_TYPE, WIDGET_RESOURCES } from "../lib/mcp/widgets/index";

// Keep bearer verification offline: with no Supabase env, userFromBearer
// returns null, so presented tokens fail closed to anonymous and account
// tools return the OAuth challenge. Env is read at call time, so deleting
// here (after imports) still governs every call below.
delete process.env.SUPABASE_URL;
delete process.env.NEXT_PUBLIC_SUPABASE_URL;
delete process.env.SUPABASE_ANON_KEY;
delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

type AnyRecord = Record<string, any>;
type ToolDef = { name: string; title?: string; description: string; inputSchema: AnyRecord; outputSchema?: AnyRecord; annotations: AnyRecord; securitySchemes: unknown; _meta?: AnyRecord };

const ORIGIN = "https://www.artispreneur.com";
const SANDBOX_DOMAIN = "https://web-sandbox.oaiusercontent.com";
const PUBLIC_NAMES = ["get_pricing", "check_release_readiness", "list_desks", "list_skills", "get_skill", "get_desk_prompt", "plan_release", "find_skills", "get_epk_outline", "royalty_projection_calculator"];
const ACCOUNT_NAMES = ["whoami", "search_directory", "list_contacts", "add_contact", "list_catalog", "list_deliverables"];
const VERIFY_NAMES = ["verify_isrc_release", "validate_release_pack"];
const EXECUTOR_NAMES = ["save_deliverable", "upsert_catalog_track", "build_epk", "queue_action_draft", "list_royalty_destinations", "plan_royalty_registration", "sweep_catalog", "list_royalty_runs"];
EXECUTOR_NAMES.splice(4, 0, "list_song_registrations", "record_song_registration");
const RENDER_NAMES = ["render_release_checklist", "render_epk_outline"];
const ALL_TOOLS = [...PUBLIC_NAMES, ...VERIFY_NAMES, ...ACCOUNT_NAMES, ...EXECUTOR_NAMES, ...RENDER_NAMES];
const WRITE_NAMES = new Set(["add_contact", "save_deliverable", "upsert_catalog_track", "build_epk", "queue_action_draft", "plan_royalty_registration", "sweep_catalog", "record_song_registration"]);
const ROYALTY_NAMES = new Set(["list_royalty_destinations", "plan_royalty_registration", "sweep_catalog", "list_royalty_runs"]);
for (const n of ["list_song_registrations", "record_song_registration"]) ROYALTY_NAMES.add(n);

let nextId = 1;
let callCount = 0;
function request(body: unknown, headers: Record<string, string> = {}) {
  // Fresh source IP per call so the per-IP unified rate guard (60/min) can
  // never trip inside this suite.
  const ip = `198.51.100.${(callCount++ % 50) + 1}`;
  return new Request(`${ORIGIN}/mcp`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "x-vercel-forwarded-for": ip, ...headers }, body: JSON.stringify(body) });
}
const rpc = (method: string, params?: unknown) => ({ jsonrpc: "2.0", id: nextId++, method, ...(params ? { params } : {}) });
async function call(method: string, params?: unknown, headers: Record<string, string> = {}) {
  const res = await handleUnifiedMcp(request(rpc(method, params), headers));
  return { status: res.status, headers: res.headers, body: (await res.json()) as any };
}

test("unified tools/list returns exactly 30 tools with per-tool auth, explicit annotations and output schemas", async () => {
  const { status, body } = await call("tools/list");
  assert.equal(status, 200);
  const listed = body.result.tools as ToolDef[];
  assert.equal(ALL_TOOLS.length, 30);
  assert.deepEqual(listed.map((t) => t.name), ALL_TOOLS);
  assert.deepEqual((UNIFIED_TOOLS as unknown as ToolDef[]).map((t) => t.name), ALL_TOOLS);
  assert.deepEqual(listed, UNIFIED_TOOLS as unknown as ToolDef[]);
  const byName = new Map(listed.map((t) => [t.name, t]));
  for (const t of listed) {
    assert.ok(t.securitySchemes, `${t.name}: top-level securitySchemes`);
    assert.deepEqual(t._meta?.securitySchemes, t.securitySchemes, `${t.name}: _meta.securitySchemes mirror`);
    for (const k of ["readOnlyHint", "destructiveHint", "openWorldHint"] as const) assert.equal(typeof t.annotations?.[k], "boolean", `${t.name}: ${k}`);
    assert.equal(t.annotations?.title, t.title, `${t.name}: annotations.title`);
    assert.ok(t.outputSchema, `${t.name}: outputSchema`);
    assert.equal(t.inputSchema?.additionalProperties, false, `${t.name}: strict input`);
    assert.equal(t.annotations?.readOnlyHint, !WRITE_NAMES.has(t.name), `${t.name}: only the signed-in account writes are writes`);
    if (WRITE_NAMES.has(t.name)) assert.equal(t.annotations?.destructiveHint, false, `${t.name}: no write is destructive`);
  }
  for (const name of [...PUBLIC_NAMES, ...VERIFY_NAMES, ...RENDER_NAMES]) {
    const tool = byName.get(name);
    assert.ok(tool, name);
    assert.deepEqual(tool.securitySchemes, [{ type: "noauth" }], name);
  }
  for (const name of [...ACCOUNT_NAMES, ...EXECUTOR_NAMES]) {
    const tool = byName.get(name);
    assert.ok(tool, name);
    assert.deepEqual(tool.securitySchemes, [{ type: "oauth2", scopes: ["openid", "email", "profile"] }], name);
  }
  const addContact = byName.get("add_contact");
  assert.ok(addContact);
  assert.equal(addContact.annotations.readOnlyHint, false);
  assert.equal(addContact.annotations.destructiveHint, false);
  assert.equal(addContact.annotations.openWorldHint, false);
  assert.match(addContact.description, /Ask the user before calling/);
  assert.match(addContact.description, /Does not email anyone/);
});

test("unauthenticated and invalid-bearer account calls return the OAuth challenge result, never an HTTP 401", async () => {
  const accountCalls: [string, Record<string, unknown>][] = [
    ["whoami", {}],
    ["search_directory", { query: "venues" }],
    ["list_contacts", {}],
    ["add_contact", { name: "Probe Person" }],
    ["list_catalog", {}],
    ["list_deliverables", {}],
    ["save_deliverable", { type: "doc", title: "Probe", body: "Probe" }],
    ["upsert_catalog_track", { title: "Probe" }],
    ["build_epk", { artistName: "Probe", genreMain: "Pop", emailAddress: "probe@example.com" }],
    ["queue_action_draft", { to: "probe@example.com", subject: "s", body: "b", summary: "probe" }],
    ["list_royalty_destinations", {}],
    ["plan_royalty_registration", { destination: "bmi", purpose: "writer_registration" }],
    ["list_royalty_runs", {}],
  ];
  const states: [string, Record<string, string>][] = [
    ["anonymous", {}],
    ["invalid bearer", { authorization: "Bearer bogus.invalid.token" }],
  ];
  for (const [name, args] of accountCalls) {
    for (const [label, headers] of states) {
      const { status, body } = await call("tools/call", { name, arguments: args }, headers);
      assert.equal(status, 200, `${name} ${label}: challenge is a tool result, not an HTTP error`);
      assert.equal(body.result.isError, true, `${name} ${label}`);
      const challenge = body.result._meta?.["mcp/www_authenticate"];
      assert.equal(typeof challenge, "string", `${name} ${label}: challenge string`);
      assert.match(challenge, /\berror="/, `${name} ${label}: error=`);
      assert.match(challenge, /error_description="/, `${name} ${label}: error_description=`);
      assert.ok(challenge.includes(`resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource/mcp"`), `${name} ${label}: /mcp metadata URL`);
    }
  }
});

test("anonymous public-tool calls succeed through the unified handler", async () => {
  const pricing = await call("tools/call", { name: "get_pricing", arguments: {} });
  assert.equal(pricing.body.result.isError, false);
  assert.equal(pricing.body.result.structuredContent.currency, "usd");
  const desks = await call("tools/call", { name: "list_desks", arguments: {} });
  assert.equal(desks.body.result.isError, false);
  assert.equal(desks.body.result.structuredContent.desks.length, 7);
});

test("render tools return exactly their data tools' results plus the UI resource URI; data tools carry none", async () => {
  const pairs: [string, string, Record<string, unknown>, string][] = [
    ["render_release_checklist", "check_release_readiness", { master: "ready", artwork: "missing", metadata: "unknown", rights: "ready", distribution: "ready", promotion: "ready" }, RELEASE_CHECKLIST_WIDGET_URI],
    ["render_epk_outline", "get_epk_outline", { audience: "booking" }, EPK_OUTLINE_WIDGET_URI],
  ];
  for (const [renderName, dataName, args, uri] of pairs) {
    const render = await call("tools/call", { name: renderName, arguments: args });
    const data = await call("tools/call", { name: dataName, arguments: args });
    assert.equal(render.body.result.isError, false, renderName);
    assert.equal(data.body.result.isError, false, dataName);
    assert.deepEqual(render.body.result.structuredContent, data.body.result.structuredContent, renderName);
    assert.deepEqual(render.body.result.content, data.body.result.content, renderName);
    assert.equal(render.body.result._meta?.ui?.resourceUri, uri, renderName);
    assert.equal(data.body.result._meta?.ui?.resourceUri, undefined, dataName);
  }
  // Definition level: render visibility is ["model","app"], and ONLY render
  // tools carry a definition-level resourceUri (coordinator ruling WS2-Q4).
  const { body } = await call("tools/list");
  const listed = body.result.tools as ToolDef[];
  for (const t of listed) {
    if (RENDER_NAMES.includes(t.name)) {
      assert.deepEqual(t._meta?.ui?.visibility, ["model", "app"], t.name);
      assert.equal(typeof t._meta?.ui?.resourceUri, "string", t.name);
    } else {
      assert.equal(t._meta?.ui?.resourceUri, undefined, t.name);
    }
  }
  const byName = new Map(listed.map((t) => [t.name, t]));
  for (const [renderName, dataName] of [["render_release_checklist", "check_release_readiness"], ["render_epk_outline", "get_epk_outline"]] as const) {
    assert.deepEqual(byName.get(renderName)?.inputSchema, byName.get(dataName)?.inputSchema, renderName);
    assert.deepEqual(byName.get(renderName)?.outputSchema, byName.get(dataName)?.outputSchema, renderName);
  }
});

test("resources/list and resources/read serve both widget resources; unknown resources are -32602", async () => {
  const list = await call("resources/list");
  const resources = list.body.result.resources as AnyRecord[];
  assert.deepEqual(resources.map((r) => r.uri).sort(), [EPK_OUTLINE_WIDGET_URI, RELEASE_CHECKLIST_WIDGET_URI].sort());
  for (const r of resources) {
    assert.equal(r.mimeType, "text/html;profile=mcp-app", r.uri);
    assert.deepEqual(r._meta?.ui?.csp, { connectDomains: [], resourceDomains: [], frameDomains: [] }, r.uri);
    assert.equal(r._meta?.ui?.domain, SANDBOX_DOMAIN, r.uri);
  }
  const expectedModes: Record<string, string[]> = { [RELEASE_CHECKLIST_WIDGET_URI]: ["inline"], [EPK_OUTLINE_WIDGET_URI]: ["inline", "fullscreen"] };
  for (const uri of [RELEASE_CHECKLIST_WIDGET_URI, EPK_OUTLINE_WIDGET_URI]) {
    const read = await call("resources/read", { uri });
    const content = read.body.result.contents[0] as AnyRecord;
    assert.equal(content.uri, uri);
    assert.equal(content.mimeType, "text/html;profile=mcp-app", uri);
    assert.ok(typeof content.text === "string" && content.text.length > 1000, uri);
    assert.ok(!content.text.includes("http://") && !content.text.includes("https://"), `${uri}: no external URLs`);
    assert.deepEqual(content._meta?.ui?.csp, { connectDomains: [], resourceDomains: [], frameDomains: [] }, uri);
    assert.equal(content._meta?.ui?.domain, SANDBOX_DOMAIN, uri);
    assert.deepEqual(content._meta?.["openai/ui"]?.availableDisplayModes, expectedModes[uri], uri);
    // Served bytes are exactly the WS3 registry bytes (no stub, no drift).
    assert.equal(content.text, WIDGET_RESOURCES[uri].html, uri);
  }
  const unknown = await call("resources/read", { uri: "ui://artispreneur/nope/v1.html" });
  assert.equal(unknown.body.error.code, -32602);
});

test("whoami follows the OpenAI profile contract at the definition level", async () => {
  // Authenticated execution (a real Supabase token calling whoami and the
  // live profile conforming to this schema) is NOT tested here: no live
  // token exists in this environment. The definition contract is pinned
  // below and the challenge path is pinned in the challenge test; live-auth
  // execution is a pre-submission tap. No test-only auth backdoor exists.
  const { body } = await call("tools/list");
  const whoami = (body.result.tools as ToolDef[]).find((t) => t.name === "whoami");
  assert.ok(whoami);
  assert.equal(whoami._meta?.["openai/profile"], true);
  assert.deepEqual(whoami.inputSchema, { type: "object", properties: {}, additionalProperties: false });
  assert.deepEqual(whoami.outputSchema, { type: "object", additionalProperties: false, required: ["id"], properties: { id: { type: "string" }, name: { type: "string" }, email: { type: "string" }, nickname: { type: "string" } } });
  assert.equal(whoami.annotations?.readOnlyHint, true);
  assert.deepEqual(whoami.securitySchemes, [{ type: "oauth2", scopes: ["openid", "email", "profile"] }]);
  assert.match(whoami.description, /result text/);
});

test("initialize advertises tools, resources and prompts, issues no session id, and front-loads the guardrails", async () => {
  const init = await call("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "1" } });
  assert.equal(init.headers.get("mcp-session-id"), null);
  assert.deepEqual(init.body.result.capabilities, { tools: { listChanged: false }, resources: { listChanged: false }, prompts: { listChanged: false } });
  assert.deepEqual(init.body.result.serverInfo, { name: "artispreneur", title: "Artispreneur", version: SERVER_VERSION });
  assert.equal(init.body.result.instructions, UNIFIED_INSTRUCTIONS);
  const head = UNIFIED_INSTRUCTIONS.slice(0, 512);
  for (const phrase of ["Facts only", "Drafts are drafts", "Never send, publish, file, sign, or spend money", "need sign-in", "never invent"]) assert.ok(head.includes(phrase), phrase);
  const list = await call("tools/list");
  assert.equal(list.headers.get("mcp-session-id"), null);
  const ping = await call("ping");
  assert.equal(ping.headers.get("mcp-session-id"), null);
  assert.deepEqual(ping.body.result, {});
});

test("chatgpt-plugin/mcp.json declares one mixed-auth streamable-http server and no secrets", () => {
  const raw = readFileSync(new URL("../chatgpt-plugin/mcp.json", import.meta.url), "utf8");
  const manifest = JSON.parse(raw) as AnyRecord;
  assert.deepEqual(Object.keys(manifest.mcpServers), ["artispreneur"]);
  const server = manifest.mcpServers.artispreneur as AnyRecord;
  assert.equal(server.type, "streamable-http");
  assert.equal(server.url, "https://www.artispreneur.com/mcp");
  // Auth lives under extensions["com.openai"].auth (WS1 section 2.4); the
  // mode key name "clientMode" is kept per the coordinator ruling (WS2-Q1)
  // and needs portal validation before submission.
  const auth = server.extensions?.["com.openai"]?.auth as AnyRecord | undefined;
  assert.ok(auth, "extensions.com.openai.auth present");
  assert.equal(auth.type, "mixed");
  assert.equal(auth.clientMode, "cimd");
  assert.doesNotMatch(raw, /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/);
  assert.doesNotMatch(raw, /sk-[A-Za-z0-9]|ghp_[A-Za-z0-9]|AKIA[0-9A-Z]{16}/);
  assert.doesNotMatch(raw, /token|secret|password|api[_-]?key|bearer/i);
});

test("/mcp/account keeps its 401 gate; metadata documents cover /mcp and /mcp/account with the same issuer and scopes", async () => {
  const req = new Request(`${ORIGIN}/mcp/account`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) });
  const res = await handleAccountMcp(req);
  assert.equal(res.status, 401);
  assert.equal(res.headers.get("www-authenticate"), `Bearer resource_metadata="${resourceMetadataUrl(ORIGIN)}"`);
  const saved = process.env.NEXT_PUBLIC_SUPABASE_URL;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co";
  try {
    const unified = protectedResourceMetadata(ORIGIN, "/mcp");
    const account = protectedResourceMetadata(ORIGIN);
    assert.equal(unified.resource, `${ORIGIN}/mcp`);
    assert.equal(account.resource, `${ORIGIN}/mcp/account`);
    assert.deepEqual(unified.authorization_servers, ["https://abc.supabase.co/auth/v1"]);
    assert.deepEqual(account.authorization_servers, unified.authorization_servers);
    assert.deepEqual(unified.scopes_supported, ["openid", "email", "profile"]);
    assert.deepEqual(account.scopes_supported, unified.scopes_supported);
    assert.equal(servesProtectedResourceMetadata(["mcp"]), true);
    assert.equal(servesProtectedResourceMetadata(["mcp", "account"]), true);
  } finally {
    if (saved === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = saved;
  }
});

test("widget registry has exactly the two self-contained widget resources", () => {
  assert.equal(WIDGET_RELEASE_URI, "ui://artispreneur/release-checklist/v1.html");
  assert.equal(WIDGET_EPK_URI, "ui://artispreneur/epk-outline/v1.html");
  assert.equal(WIDGET_RELEASE_URI, RELEASE_CHECKLIST_WIDGET_URI);
  assert.equal(WIDGET_EPK_URI, EPK_OUTLINE_WIDGET_URI);
  assert.deepEqual(Object.keys(WIDGET_RESOURCES).sort(), [EPK_OUTLINE_WIDGET_URI, RELEASE_CHECKLIST_WIDGET_URI].sort());
  assert.equal(DOMAIN, SANDBOX_DOMAIN);
  assert.equal(WIDGET_MIME_TYPE, "text/html;profile=mcp-app");
  const checklist = WIDGET_RESOURCES[RELEASE_CHECKLIST_WIDGET_URI];
  const epk = WIDGET_RESOURCES[EPK_OUTLINE_WIDGET_URI];
  assert.deepEqual(checklist.displayModes, ["inline"]);
  assert.deepEqual(epk.displayModes, ["inline", "fullscreen"]);
  assert.notEqual(checklist.csp, epk.csp);
  assert.notEqual(checklist.csp.connectDomains, epk.csp.connectDomains);
  const entries = [["checklist", checklist], ["epk", epk]] as [string, typeof checklist][];
  for (const [label, entry] of entries) {
    assert.equal(entry.domain, DOMAIN, label);
    assert.equal(entry.mimeType, WIDGET_MIME_TYPE, label);
    assert.deepEqual(entry.csp, { connectDomains: [], resourceDomains: [], frameDomains: [] }, label);
    assert.ok(entry.html.length > 1000, label);
    assert.ok(entry.html.startsWith("<!doctype html>"), label);
    assert.ok(entry.html.includes('<meta name="viewport"'), label);
    for (const banned of ["http://", "https://", "url(", "<script src", "<link", "<img"]) assert.ok(!entry.html.includes(banned), `${label}: ${banned}`);
    for (const banned of ["fetch(", "XMLHttpRequest", "WebSocket", "localStorage", "sessionStorage", "callTool", "eval(", "document.write", "innerHTML", "outerHTML"]) assert.ok(!entry.html.includes(banned), `${label}: ${banned}`);
    const lower = entry.html.toLowerCase();
    for (const banned of ["$20", "$25", "$200", "all-access", "pricing", "upgrade", "subscribe", "checkout"]) assert.ok(!lower.includes(banned), `${label}: ${banned}`);
  }
});

test("widget HTML renders the real structuredContent fields over the ui/* bridge", () => {
  const checklist = WIDGET_RESOURCES[RELEASE_CHECKLIST_WIDGET_URI].html;
  const epk = WIDGET_RESOURCES[EPK_OUTLINE_WIDGET_URI].html;
  const entries = [["checklist", checklist], ["epk", epk]] as [string, string][];
  for (const [label, html] of entries) {
    for (const token of ["ui/initialize", "ui/notifications/tool-result", "ui/notifications/tool-input", "window.openai", "toolOutput", "prefers-color-scheme", "sendFollowUpMessage", "Discuss in chat", "textContent"]) assert.ok(html.includes(token), `${label}: ${token}`);
  }
  for (const field of ["ready_count", "total_count", "checks", "next_action", "limitations", "checklist_complete", "needs_action", "needs_confirmation"]) assert.ok(checklist.includes(field), field);
  for (const field of ["ordered_sections", "required_content", "storyline_beats", "bio_word_targets", "claims_needing_sources", "claim_policy", "scaffold_markdown", "related_skills", "next_step", "cta", "constraints", "audience"]) assert.ok(epk.includes(field), field);
  // Only the EPK widget's own script requests a display-mode change; the
  // shared bridge helper exists in both, but the checklist never calls it.
  const widgetScript = (html: string) => {
    const m = html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(m, "inline script block");
    return m[1];
  };
  assert.ok(!widgetScript(checklist).includes("requestDisplayMode"));
  assert.ok(widgetScript(epk).includes("requestDisplayMode"));
});

test("no tool promises sends, charges, publishes, PRO/MLC/SoundExchange submissions, or contract signatures", () => {
  // Affirmative-promise patterns only: negations in the real descriptions
  // ("Does not email anyone", "nothing is scheduled or submitted", "Send
  // only dates") must keep passing. A description that phrases a promise
  // affirmatively trips the pin and needs a deliberate, justified update.
  const promisePatterns = [
    /will (send|publish|charge|submit|sign|register)\b/i,
    /\bsends?\b[^.]{0,40}\b(email|message)\b/i,
    /\bcharges?\b[^.]{0,40}\bcard\b/i,
    /\bsubmit(s|ted|ting)?\b[^.]{0,40}\b(PRO|MLC|SoundExchange|distributor)\b/,
    /\bregister(s|ing)?\b[^.]{0,40}\b(PRO|MLC|SoundExchange)\b/,
    /\bsign(s|ing|ed)?\b[^.]{0,40}\bcontract\b/i,
    /\bpublish(es|ing)?\b[^.]{0,20}\b(your|the|a|to)\b/i,
    /\b(checkout|upgrade|buy now)\b/i,
  ];
  for (const t of UNIFIED_TOOLS as unknown as ToolDef[]) {
    assert.doesNotMatch(t.name, /^(send|publish|charge|submit|sign|register)_/, t.name);
    for (const pattern of promisePatterns) assert.doesNotMatch(t.description, pattern, `${t.name}: ${pattern}`);
    // Registry names appear only in the royalties tools, which exist to
    // explain where to register; they still make no submission promise
    // (the promise patterns above apply to every tool).
    if (ROYALTY_NAMES.has(t.name)) continue;
    assert.ok(!t.description.includes("SoundExchange"), t.name);
    assert.doesNotMatch(t.description, /\b(PRO|MLC)\b/, t.name);
  }
  // The unified instructions forbid inventing facts.
  assert.match(UNIFIED_INSTRUCTIONS, /never invent/);
  assert.match(UNIFIED_INSTRUCTIONS, /Facts only/);
  // Source level, in the style of the existing account-tool scan: the
  // unified handler has no send/AI/stripe/execution surface at all.
  const unifiedSrc = readFileSync(new URL("../lib/mcp/unified.ts", import.meta.url), "utf8");
  for (const forbidden of ["sendEmail", "streamText", "generateText", "executeTool", "reserveRunCredits", "stripe", "fetch("]) assert.ok(!unifiedSrc.includes(forbidden), forbidden);
});

test("prompts and unknown-tool errors still work through the unified handler", async () => {
  const list = await call("prompts/list");
  assert.ok(list.body.result.prompts.length > 0);
  const get = await call("prompts/get", { name: "release-plan-my-next-release" });
  assert.match(get.body.result.messages[0].content.text, /release rollout plan/);
  const missing = await call("prompts/get", { name: "nope" });
  assert.equal(missing.body.error.code, -32602);
  const unknown = await call("tools/call", { name: "nope_nope", arguments: {} });
  assert.equal(unknown.body.error.code, -32602);
});

test("anonymous validate_release_pack runs through the unified handler; executor calls never reach the database anonymously", async () => {
  const pack = { release: { title: "Single", primary_artist: "Pat Dia", primary_genre: "Hip-Hop", release_date: "2027-03-05" }, tracks: [{ title: "One", isrc: "USRC17607839", writers: ["Pat"], publishing_splits: [{ name: "Pat", share: 90 }] }], as_of: "2027-01-01" };
  const { status, body } = await call("tools/call", { name: "validate_release_pack", arguments: pack });
  assert.equal(status, 200);
  assert.equal(body.result.isError, false);
  assert.equal(body.result.structuredContent.status, "needs_fixes");
  assert.ok(body.result.structuredContent.checklist.some((l: string) => l.includes("90%")));
  const bad = await call("tools/call", { name: "verify_isrc_release", arguments: { isrc: "x", unexpected: true } });
  assert.equal(bad.body.result.isError, true, "strict arguments, no network call");
});

test("list_roster is listed only while the roster workspace is on, and needs sign-in", async () => {
  const names = async () => ((await call("tools/list")).body.result.tools as ToolDef[]).map((t) => t.name);
  assert.equal((await names()).includes("list_roster"), false);
  process.env.ROSTER_WORKSPACE_ENABLED = "true";
  try {
    assert.deepEqual(await names(), [...ALL_TOOLS, "list_roster"]);
    const { body } = await call("tools/call", { name: "list_roster", arguments: {} });
    assert.equal(body.result.isError, true);
    assert.equal(typeof body.result._meta?.["mcp/www_authenticate"], "string");
  } finally {
    delete process.env.ROSTER_WORKSPACE_ENABLED;
  }
});
