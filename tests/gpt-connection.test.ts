import test from "node:test";
import assert from "node:assert/strict";
import { bearerFrom, makeKey, newEpoch, parseKey } from "../lib/gpt/key";
import { SaveDocumentSchema } from "../lib/gpt/documents";
import { buildOpenApi } from "../lib/gpt/openapi";
import { buildPack, PACK_ROOT, GPT_INSTRUCTION_LIMIT } from "../lib/export/pack";

const SECRET = "test-secret-not-real";
const USER = "123e4567-e89b-12d3-a456-426614174000";
const OTHER = "223e4567-e89b-12d3-a456-426614174000";

test("a key made for a user parses back to that user and epoch", () => {
  const epoch = newEpoch();
  assert.deepEqual(parseKey(SECRET, makeKey(SECRET, USER, epoch)), { userId: USER, epoch });
});

test("a tampered, swapped-user, wrong-secret or malformed key is rejected", () => {
  const epoch = newEpoch();
  const key = makeKey(SECRET, USER, epoch);
  assert.equal(parseKey("other-secret", key), null);
  assert.equal(parseKey(SECRET, key.replace(USER, OTHER)), null);
  assert.equal(parseKey(SECRET, key.slice(0, -2) + "xx"), null);
  for (const bad of ["", null, undefined, "apk_", "Bearer x", "apk_zz.zz.zz", `apk_${epoch}.${USER}`, "x".repeat(500)]) {
    assert.equal(parseKey(SECRET, bad as string), null, String(bad));
  }
});

test("each new epoch gives a different key (revoking replaces the old one)", () => {
  assert.notEqual(makeKey(SECRET, USER, newEpoch()), makeKey(SECRET, USER, newEpoch()));
});

test("bearer header parsing", () => {
  assert.equal(bearerFrom("Bearer abc"), "abc");
  assert.equal(bearerFrom("bearer abc"), "abc");
  assert.equal(bearerFrom("Basic abc"), null);
  assert.equal(bearerFrom(null), null);
});

test("save-document input: needs title and body, defaults type, rejects extras and unknown types", () => {
  assert.equal(SaveDocumentSchema.parse({ title: " Bio ", body: "Hello" }).type, "doc");
  assert.equal(SaveDocumentSchema.parse({ title: "Bio", body: "x", type: "bio" }).type, "bio");
  assert.equal(SaveDocumentSchema.safeParse({ title: "", body: "x" }).success, false);
  assert.equal(SaveDocumentSchema.safeParse({ title: "a", body: "" }).success, false);
  assert.equal(SaveDocumentSchema.safeParse({ title: "a", body: "x", type: "rm -rf" }).success, false);
  assert.equal(SaveDocumentSchema.safeParse({ title: "a", body: "x", user_id: OTHER }).success, false);
  assert.equal(SaveDocumentSchema.safeParse({ title: "a", body: "x".repeat(60_001) }).success, false);
});

test("OpenAPI describes exactly the three calls, with bearer auth and the origin", () => {
  const spec = buildOpenApi("https://example.com");
  assert.equal(spec.openapi, "3.1.0");
  assert.equal(spec.servers[0].url, "https://example.com");
  assert.deepEqual(Object.keys(spec.paths).sort(), ["/api/gpt/documents", "/api/gpt/library", "/api/gpt/record"]);
  const ids = Object.values(spec.paths).flatMap((p) => Object.values(p).map((o: { operationId: string }) => o.operationId)).sort();
  assert.deepEqual(ids, ["getArtistRecord", "listSavedWork", "saveDocument"]);
  assert.equal(spec.components.securitySchemes.personalKey.scheme, "bearer");
});

test("pack ships the schema and setup steps; instructions still fit", () => {
  const pack = buildPack();
  const spec = JSON.parse(pack[`${PACK_ROOT}/chatgpt/custom-gpt/openapi.json`]);
  assert.ok(spec.paths["/api/gpt/documents"]);
  assert.match(pack[`${PACK_ROOT}/chatgpt/custom-gpt/SETUP.md`], /Connect to ChatGPT/);
  const instr = pack[`${PACK_ROOT}/chatgpt/custom-gpt/instructions.txt`];
  assert.ok(instr.length < GPT_INSTRUCTION_LIMIT, `${instr.length} chars`);
  assert.match(instr, /saveDocument/);
  assert.match(instr, /ONLY after they say yes/);
});

import { checkReleaseReadiness, callPublicTool, PUBLIC_TOOLS, handlePublicMcp } from "../lib/mcp/public";
const ready = { master: "ready", artwork: "ready", metadata: "ready", rights: "ready", distribution: "ready", promotion: "ready" };
function request(method: string, params: Record<string, unknown> = {}, id: number | undefined = 1) {
  return new Request("https://www.artispreneur.com/mcp", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", ...(id === undefined ? {} : { id }), method, params }) });
}
test("all tools declare anonymous, safe, retryable semantics", () => {
  for (const tool of PUBLIC_TOOLS) {
    assert.deepEqual(tool.securitySchemes, [{ type: "noauth" }]);
    assert.deepEqual(tool._meta.securitySchemes, tool.securitySchemes);
    assert.equal(tool.annotations.title, tool.title);
    assert.deepEqual(tool.annotations, { title: tool.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false });
  }
});
test("complete checklist is self-reported, not launch approval", () => {
  const result = checkReleaseReadiness(ready);
  assert.equal(result.ready_count, 6);
  assert.equal(result.status, "checklist_complete");
  assert.match(result.limitations, /not a launch approval/);
  assert.equal(result.checks.length, 6);
});
test("missing rights is actionable and never cleared by other ready inputs", () => {
  const result = checkReleaseReadiness({ ...ready, rights: "missing" });
  assert.equal(result.status, "needs_action");
  assert.equal(result.ready_count, 5);
  assert.match(result.checks.find((c) => c.key === "rights")!.next_action, /permissions/);
});
test("unknown is not inferred as ready", () => {
  const result = checkReleaseReadiness({ ...ready, distribution: "unknown" });
  assert.equal(result.status, "needs_confirmation");
  assert.equal(result.ready_count, 5);
});
test("fixed rubric is deterministic and has no numeric success claim", () => {
  assert.deepEqual(checkReleaseReadiness(ready), checkReleaseReadiness(ready));
  assert.equal("success_probability" in checkReleaseReadiness(ready), false);
});
test("rejects omitted, invalid and unnecessary private fields", () => {
  for (const invalid of [{}, { ...ready, rights: true }, { ...ready, email: "private@example.com" }, { ...ready, conversation: "raw chat" }]) {
    assert.throws(() => checkReleaseReadiness(invalid));
  }
});
test("tool call returns matching text and structured content", () => {
  const result = callPublicTool("check_release_readiness", ready);
  assert.equal(result.isError, false);
  assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
});
test("RPC lists the readiness tool and calls it", async () => {
  const list = await (await handlePublicMcp(request("tools/list"))).json();
  assert.ok(list.result.tools.find((t: { name: string }) => t.name === "check_release_readiness"));
  const call = await (await handlePublicMcp(request("tools/call", { name: "check_release_readiness", arguments: ready }))).json();
  assert.equal(call.result.structuredContent.ready_count, 6);
});
test("RPC rejects extra data without echoing it", async () => {
  const call = await (await handlePublicMcp(request("tools/call", { name: "check_release_readiness", arguments: { ...ready, token: "private" } }))).json();
  // Invalid arguments are a tool execution error (MCP 2025-11-25), still without echoing the extra field or value.
  assert.equal(call.result.isError, true);
  assert.doesNotMatch(JSON.stringify(call), /private|token/);
});
test("non-allowed browser Origin is denied", async () => {
  const req = request("tools/list");
  req.headers.set("origin", "https://example.net");
  assert.equal((await handlePublicMcp(req)).status, 403);
});
test("GET 405 is intentional when standalone SSE is unsupported", async () => {
  assert.equal((await handlePublicMcp(new Request("https://www.artispreneur.com/mcp"))).status, 405);
});
