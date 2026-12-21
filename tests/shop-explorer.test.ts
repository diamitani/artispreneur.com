import { test } from "node:test";
import assert from "node:assert/strict";
import { NEXT_PRODUCTS } from "../lib/marketing/next-products";
import { getShopItems, getShopCategories, filterShopItems } from "../lib/shop/catalog";
import { getSkills } from "../lib/skills/catalog";
import { MARKETPLACE_SERVICES } from "../lib/register-business/marketplace";

test("EIN and PRO are first, every product has a lightbox explainer, no em or en dashes", () => {
  assert.equal(NEXT_PRODUCTS[0].slug, "ein-pro-setup");
  assert.equal(NEXT_PRODUCTS.length, 8);
  const questions = NEXT_PRODUCTS.flatMap((p) => p.explainers.map((e) => e.question));
  assert.ok(questions.includes("What is an E.I.N.?"));
  assert.ok(questions.includes("What is a P.R.O.?"));
  for (const p of NEXT_PRODUCTS) {
    assert.ok(p.explainers.length >= 1, p.slug);
    for (const e of p.explainers) for (const v of [e.what, e.who, e.get, e.price]) assert.ok(v.length > 10);
    assert.ok(!/[—–]/.test(JSON.stringify(p)), p.slug);
  }
});

test("shop inventories every real skill and workflow run, EIN and PRO first", () => {
  const items = getShopItems();
  assert.equal(items.filter((i) => i.kind === "skill").length, getSkills().length);
  assert.equal(items.filter((i) => i.kind === "workflow").length, MARKETPLACE_SERVICES.length);
  assert.deepEqual(items.slice(0, 4).map((i) => i.slug),
    ["get-ein", "register-with-pro", "ein-guided-setup", "pro-guide"]);
  const epk = items.find((i) => i.slug === "create-an-epk" && i.kind === "skill")!;
  assert.match(epk.priceLabel, /\$19\.99 \/ \$29/);
  for (const i of items) {
    assert.ok(i.priceLabel.length > 0 && i.href.startsWith("/") || i.href.startsWith("https://"), i.slug);
    assert.ok(!/[—–]/.test(i.priceLabel), i.slug);
  }
  assert.ok(getShopCategories(items).length >= 10);
  assert.ok(filterShopItems(items, "ein", "All", "All").length >= 2);
  assert.equal(filterShopItems(items, "", "All", "workflow").length, MARKETPLACE_SERVICES.length);
  assert.equal(filterShopItems(items, "zzzznope", "All", "All").length, 0);
});
