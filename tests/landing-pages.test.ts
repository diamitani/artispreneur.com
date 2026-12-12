import test from "node:test";
import assert from "node:assert/strict";
import { getMarketplaceSkillProducts, resolveProductSlug, PRODUCTS } from "../lib/products";

test("the four campaign pages map to real catalog products", () => {
  const slugs = ["per-release-campaign", "all-access", "epk-builder", "directory-download"];
  for (const s of slugs) {
    const canonical = resolveProductSlug(s);
    assert.ok(PRODUCTS.some((p) => p.slug === canonical), `missing product for ${s}`);
  }
});

test("per-release campaign stays waitlist-only (planned, no price exposed)", () => {
  const p = PRODUCTS.find((x) => x.slug === "per-release-campaign");
  assert.equal(p?.availability, "planned");
  assert.equal(p?.amountCents, 0);
});

test("first four Artist Shop departments resolve with skills each", () => {
  const skills = getMarketplaceSkillProducts();
  const order: string[] = [];
  for (const s of skills) if (!order.includes(s.department)) order.push(s.department);
  const first4 = order.slice(0, 4);
  assert.equal(first4.length, 4);
  for (const d of first4) {
    assert.ok(skills.some((s) => s.department === d), `no skills for ${d}`);
  }
});
