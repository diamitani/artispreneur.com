/** Sitemap lists real, indexable pages once, at their canonical address. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync("app/sitemap.ts", "utf8");
const staticRoutes = Array.from(
  (src.match(/const staticRoutes = \[([\s\S]*?)\]\.map/)?.[1] ?? "").matchAll(/"([^"]*)"/g),
).map((m) => m[1]);

test("static sitemap routes are unique and include the core pages", () => {
  assert.equal(new Set(staticRoutes).size, staticRoutes.length, "every route once");
  for (const p of ["/product", "/agents", "/developers", "/marketplace", "/directory", "/academy", "/pricing", "/intake", "/about", "/careers", "/investors", "/resources", "/enterprise", "/epks", "/split-sheets"]) {
    assert.ok(staticRoutes.includes(p), `${p} listed`);
  }
});

test("sitemap skips redirects, canonicalised duplicates and noindex pages", () => {
  // /contracts 308s to /split-sheets; /terms and /privacy canonicalise to /legal/*.
  for (const gone of ["/contracts", "/terms", "/privacy"]) assert.ok(!staticRoutes.includes(gone), `${gone} not listed`);
  // /epk/<slug> frames are noindex; /epks is the indexable list.
  assert.doesNotMatch(src, /EPK_SLUGS/);
  // Legacy playbook slugs are listed at the skill page they 308 to.
  assert.match(src, /MARKETING_SLUG_MAP\[slug\]/);
  assert.match(src, /getSkills\(\)/);
});

test("journey step pages are listed", () => {
  assert.match(src, /\["start", "run", "grow"\]\.map/);
  assert.match(src, /\/journey\/\$\{stage\}/);
});

test("legacy playbook addresses redirect permanently", () => {
  const page = readFileSync("app/(marketing)/services/[slug]/page.tsx", "utf8");
  assert.match(page, /permanentRedirect\(`\/services\/\$\{canonical\}`\)/);
});
test("public product sitemap URLs use the same slugs as product pages", () => {
  const page = readFileSync("app/(marketing)/products/[slug]/page.tsx", "utf8");
  assert.match(page, /NEXT_PRODUCTS\.map\(/);
  assert.match(src, /const productPages = NEXT_PRODUCTS\.map\(/);
  assert.match(src, /\/products\/\$\{slug\}/);
  assert.match(src, /\.\.\.productPages/);
});
