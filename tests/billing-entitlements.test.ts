import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tierForProductSlug } from "../lib/tiers";
import { ALL_ACCESS_SLUG, LABEL_SLUG } from "../lib/products";

test("only canonical subscription products map to paid tiers", () => {
  assert.equal(tierForProductSlug(ALL_ACCESS_SLUG), "all_access");
  assert.equal(tierForProductSlug(LABEL_SLUG), "label");
  for (const slug of ["", "unknown", "create-an-epk", "all_access", "label ", "ALL-ACCESS"]) {
    assert.equal(tierForProductSlug(slug), null, slug);
  }
});

test("webhook denies unmapped subscription product before profile update", () => {
  const source = readFileSync("app/api/billing/webhook/route.ts", "utf8");
  const start = source.indexOf('} else if (session.mode === "subscription")');
  const end = source.indexOf('case "customer.subscription.updated"', start);
  assert.ok(start >= 0 && end > start);
  const subscription = source.slice(start, end);
  assert.match(subscription, /const tier = tierForProductSlug\(productSlug\);/);
  assert.match(subscription, /if \(!tier\)\s*\{[^}]*break;/);
  assert.ok(subscription.indexOf("if (!tier)") < subscription.indexOf('.from("profiles")'));
  assert.ok(!subscription.includes('?? "all_access"'));
  assert.ok(!subscription.includes("defaulting tier"));
});


test("promotion checkout stays scoped to canonical All-Access and Stripe validation", () => {
  const source = readFileSync("app/api/billing/checkout/route.ts", "utf8");
  assert.match(source, /slug === ALL_ACCESS_SLUG \? \{\s*allow_promotion_codes: effectiveAmountCents >= resolved\.amountCents,\s*payment_method_collection: "if_required" as const/);
  assert.ok(!source.includes("percent_off"), "discounts are validated by Stripe, not invented by the app");
  assert.ok(!source.includes("req.json().coupon"));
  assert.match(source, /mode,\s*line_items: \[lineItem\]/);
});
