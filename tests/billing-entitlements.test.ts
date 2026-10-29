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

test("revenue-fix 2026-10-28: Pro tier gets a paid AI allowance, not free-tier zero", () => {
  // A Pro subscriber previously resolved to 0 in aiAllowance, so harness
  // routes answered 402 ("Free AI needs your own key") to a paying user.
  // Ladder promise: 20x token capacity vs All-Access 5x on a 100k base.
  const entitlement = readFileSync("lib/ai/entitlement.ts", "utf8");
  assert.match(entitlement, /tier === "pro" \? 2000000/);
  assert.equal((entitlement.match(/tier === "pro" \? 2000000/g) ?? []).length, 2,
    "both aiAllowance branches (plans on/off) must price Pro");
  const budgets = readFileSync("lib/budgets.ts", "utf8");
  assert.match(budgets, /PRO_DAILY_TOKEN_BUDGET = 2_000_000/);
  assert.match(budgets, /if \(tier === "pro"\) return PRO_DAILY_TOKEN_BUDGET;/);
});

test("revenue-fix 2026-10-28: webhook withholds tier on unpaid checkout sessions", () => {
  const source = readFileSync("app/api/billing/webhook/route.ts", "utf8");
  const start = source.indexOf('} else if (session.mode === "subscription")');
  const end = source.indexOf('case "customer.subscription.created"', start);
  assert.ok(start >= 0 && end > start);
  const subscription = source.slice(start, end);
  assert.match(subscription, /session\.payment_status === "unpaid"/);
  assert.ok(
    subscription.indexOf('payment_status === "unpaid"') <
      subscription.indexOf('.from("profiles")'),
    "unpaid guard must precede the tier write",
  );
});

test("revenue-fix 2026-10-28: webhook handles subscription.created without granting pre-payment", () => {
  const source = readFileSync("app/api/billing/webhook/route.ts", "utf8");
  assert.ok(source.includes('case "customer.subscription.created":'));
  const created = source.slice(source.indexOf('case "customer.subscription.created":'));
  assert.match(
    created,
    /event\.type === "customer\.subscription\.created" &&\s*sub\.status !== "active" &&\s*sub\.status !== "trialing"/,
  );
});

test("revenue-fix 2026-10-28: anonymous checkout returns buyer to pricing after sign-in", () => {
  const source = readFileSync("components/billing/CheckoutButton.tsx", "utf8");
  assert.match(source, /window\.location\.href = "\/login\?next=\/pricing";/);
});
