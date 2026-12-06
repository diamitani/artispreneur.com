import assert from "node:assert/strict";
import { PRODUCT_TABS, productTabData } from "../lib/home-products";

const data = productTabData(); // throws if a slug is missing from the skills catalog
assert.equal(data.length, PRODUCT_TABS.length);
for (const t of data) {
  assert.ok(t.cards.length > 0 && t.link.href.startsWith("/"));
  for (const c of t.cards) assert.ok(c.name && c.deliverables.length > 0);
}
assert.ok(data.some((t) => t.examples));
console.log("home-products ok");
