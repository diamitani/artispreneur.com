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
