import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACCOUNT_TOOL_NAMES, ACCOUNT_TOOLS, handleAccountMcp, resourceMetadataUrl } from "../lib/mcp/account";
import { protectedResourceMetadata } from "../lib/mcp/oauth";
import { servesProtectedResourceMetadata } from "../lib/mcp/account-path";

const rpc = (body: unknown, headers: Record<string, string> = {}) => new Request("https://www.artispreneur.com/mcp/account", {
  method: "POST",
  headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
  body: JSON.stringify(body),
});

test("no token: 401 that points MCP clients at the sign-in metadata", async () => {
  for (const headers of [{}, { authorization: "Bearer " }, { authorization: "Basic abc" }] as Record<string, string>[]) {
    const res = await handleAccountMcp(rpc({ jsonrpc: "2.0", id: 1, method: "tools/list" }, headers));
    assert.equal(res.status, 401);
    assert.equal(res.headers.get("www-authenticate"), `Bearer resource_metadata="${resourceMetadataUrl("https://www.artispreneur.com")}"`);
  }
});

test("protected resource metadata names the resource and Supabase as the auth server", () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co";
  const m = protectedResourceMetadata("https://www.artispreneur.com");
  assert.equal(m.resource, "https://www.artispreneur.com/mcp/account");
  assert.deepEqual(m.authorization_servers, ["https://abc.supabase.co/auth/v1"]);
  assert.deepEqual(m.bearer_methods_supported, ["header"]);
  assert.equal(resourceMetadataUrl(), "https://www.artispreneur.com/.well-known/oauth-protected-resource/mcp/account");
});

test("protected resource metadata exists only for /mcp/account, never for the public /mcp server", () => {
  assert.equal(servesProtectedResourceMetadata(["mcp", "account"]), true);
  for (const p of [undefined, [], ["mcp"], ["mcp", "account", "x"], ["account"]]) {
    assert.equal(servesProtectedResourceMetadata(p), false, JSON.stringify(p));
  }
});

test("every account tool has annotations.title equal to its title", () => {
  assert.deepEqual(ACCOUNT_TOOL_NAMES, ["whoami", "search_directory", "list_contacts", "add_contact", "list_catalog", "list_deliverables"]);
  for (const t of ACCOUNT_TOOLS) assert.equal(t.annotations.title, t.title, t.name);
});

test("account tools stay inside the artist's own records and spend nothing", () => {
  assert.deepEqual(ACCOUNT_TOOL_NAMES, ["whoami", "search_directory", "list_contacts", "add_contact", "list_catalog", "list_deliverables"]);
  const src = readFileSync("lib/mcp/account.ts", "utf8");
  for (const forbidden of ["paidModel", "streamText", "generateText", "@/lib/stripe", "sendEmail", "executeTool", "reserveRunCredits"]) {
    assert.ok(!src.includes(forbidden), forbidden);
  }
  // Every query is scoped to the signed-in user.
  assert.equal((src.match(/\.eq\("user_id", userId\)/g) ?? []).length, 3);
  assert.match(src, /insert\(\{ \.\.\.rowFromInput\(input\.data\), user_id: userId \}\)/);
});

test("consent and decision routes are same-site and require a session", () => {
  const decision = readFileSync("app/api/oauth/decision/route.ts", "utf8");
  assert.match(decision, /origin !== req\.nextUrl\.origin/);
  assert.match(decision, /auth\.getUser\(\)/);
  const consent = readFileSync("app/(marketing)/oauth/consent/page.tsx", "utf8");
  assert.match(consent, /redirect\(`\/login\?next=/);
});
