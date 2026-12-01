import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

interface HeaderRule {
  source: string;
  headers: Array<{ key: string; value: string }>;
}

test("vercel.json allows same-origin EPK framing while preserving global security headers", () => {
  const raw = readFileSync(path.join(process.cwd(), "vercel.json"), "utf8");
  const config = JSON.parse(raw) as { headers?: HeaderRule[] };
  const globalRule = config.headers?.find((rule) => rule.source === "/(.*)");
  assert.ok(globalRule, "global /(.*) header rule must exist");

  const map = new Map(globalRule.headers.map((h) => [h.key, h.value]));

  // /epk/pat-dia frames /epk-showcase/pat-dia.html on the same origin; DENY breaks it.
  assert.equal(map.get("X-Frame-Options"), "SAMEORIGIN");
  assert.notEqual(map.get("X-Frame-Options"), "DENY");

  const hsts = map.get("Strict-Transport-Security") ?? "";
  assert.match(hsts, /max-age=63072000/);
  assert.match(hsts, /includeSubDomains/);
  assert.match(hsts, /preload/);

  assert.equal(map.get("X-Content-Type-Options"), "nosniff");
  assert.equal(map.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.ok(map.get("Permissions-Policy"), "Permissions-Policy header must remain set");
});
