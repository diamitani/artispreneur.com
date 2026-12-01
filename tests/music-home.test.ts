import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getSkills } from "../lib/skills/catalog";
import { ALL_ACCESS_PRICE_CENTS, PRO_PRICE_CENTS, LABEL_PRICE_CENTS } from "../lib/products";

const page = readFileSync("app/(marketing)/page.tsx", "utf8");
const css = readFileSync("app/(marketing)/music-home.css", "utf8");
test("music home quick starts resolve to real skill pages", () => {
  const starters = ["create-an-epk", "release-music-with-dsp", "create-split-sheet-agreement", "get-ein"];
  for (const slug of starters) assert.ok(getSkills().some(s => s.slug === slug), slug);
});
test("music home keeps current pricing and catalog, rather than stale guide offers", () => {
  assert.equal(getSkills().length, 48);
  assert.equal(ALL_ACCESS_PRICE_CENTS, 2000);
  assert.equal(PRO_PRICE_CENTS, 20000);
  assert.equal(LABEL_PRICE_CENTS, 2500);
  assert.ok(page.includes("planned, not available to buy"));
  assert.ok(page.includes("CSV are free for signed-in artists"));
  assert.ok(!page.includes("53,612")); // canonical directory import, not another hardcoded count
});
test("music home is marketing-only, keyboard accessible and motion considerate", () => {
  assert.ok(!page.includes("TryArtie")); // one Ask Artie entry point on the landing page: the hero console
  assert.ok(page.includes('<details'));
  assert.ok(css.includes("prefers-reduced-motion"));
  assert.ok(css.includes(":focus-visible"));
  assert.ok(!page.includes('fetch('));
});
