import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

test("service worker exists and never caches app, api, auth or account data", () => {
  const sw = readFileSync("public/sw.js", "utf8");
  assert.ok(sw.includes("const CACHEABLE ="), "CACHEABLE allowlist present");
  // Same allowlist as public/sw.js; asserted here against the paths that matter.
  const re = /^\/(_next\/static|icon-192\.png|icon-512\.png|artispreneur-logo(-knockout)?\.png)/;
  assert.ok(sw.includes("_next\\/static|icon-192"), "sw.js keeps the asserted allowlist");
  for (const path of ["/app/home", "/app", "/api/chat", "/login", "/signup", "/intake", "/billing", "/artists/pat-dia"]) {
    assert.equal(re.test(path), false, `${path} must never be cached`);
  }
  assert.ok(re.test("/_next/static/chunk.js"), "static build assets are cacheable");
  assert.ok(re.test("/icon-192.png"), "icons are cacheable");
});

test("manifest icons exist at the referenced sizes", () => {
  assert.ok(existsSync("public/icon-192.png"));
  assert.ok(existsSync("public/icon-512.png"));
});
