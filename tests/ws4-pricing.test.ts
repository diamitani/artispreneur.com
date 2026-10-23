import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import {
  ALL_ACCESS_ANNUAL_PRICE_CENTS,
  ALL_ACCESS_EFFECTIVE_MONTHLY_CENTS,
  ALL_ACCESS_MINIMUM_CHECKOUT_CENTS,
  ALL_ACCESS_PRICE_CENTS,
  ALL_ACCESS_SLUG,
  LABEL_SLUG,
  PER_RELEASE_SLUG,
  formatPriceCents,
  getBillingCadencePrice,
  getBillingCadencePrices,
  getProduct,
  getPurchasableBillingCadencePrices,
  getPurchasableSubscriptionProducts,
  isPurchasableProduct,
  resolveCheckoutPrice,
} from "../lib/products";

/* Reload lib/products.ts with a controlled env (Stripe price IDs are
   read from env at module load, per the WS4 Codex design). */
async function loadProducts(overrides: Record<string, string | undefined>) {
  const original = { ...process.env };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return await import(`../lib/products.ts?test=${randomUUID()}`);
  } finally {
    for (const key of Object.keys(process.env)) {
      if (!(key in original)) delete process.env[key];
    }
    Object.assign(process.env, original);
  }
}

/* ---------------- Canonical annual price ---------------- */

test("All-Access canonical price is $96.45 per year and nothing else", () => {
  assert.equal(ALL_ACCESS_PRICE_CENTS, 9645);
  assert.equal(ALL_ACCESS_ANNUAL_PRICE_CENTS, 9645);
  assert.equal(formatPriceCents(ALL_ACCESS_PRICE_CENTS), "$96.45");
  const allAccess = getProduct(ALL_ACCESS_SLUG)!;
  assert.ok(allAccess);
  assert.equal(allAccess.amountCents, 9645);
  assert.equal(allAccess.billingModel, "subscription");
  assert.equal(isPurchasableProduct(allAccess), true);
});

test("effective monthly framing is arithmetic on the real annual price", () => {
  // 9645 / 12 = 803.75, rounded to 804 cents ($8.04). Not a monthly plan.
  assert.equal(ALL_ACCESS_EFFECTIVE_MONTHLY_CENTS, 804);
  assert.equal(ALL_ACCESS_EFFECTIVE_MONTHLY_CENTS, Math.round(9645 / 12));
  assert.equal(formatPriceCents(ALL_ACCESS_EFFECTIVE_MONTHLY_CENTS), "$8.04");
});

test("All-Access exposes exactly one purchase variant: annual", () => {
  const allAccess = getProduct(ALL_ACCESS_SLUG)!;
  const variants = getBillingCadencePrices(allAccess);
  assert.equal(variants.length, 1);
  assert.equal(variants[0].cadence, "annual");
  assert.equal(variants[0].amountCents, 9645);
  assert.equal(variants[0].compareAtAnnualAmountCents, undefined);
  assert.equal(getBillingCadencePrice(allAccess, "monthly"), undefined);
});

test("discount floor for WS4b is half the canonical price, rounded up", () => {
  assert.equal(ALL_ACCESS_MINIMUM_CHECKOUT_CENTS, 4823);
  assert.equal(ALL_ACCESS_MINIMUM_CHECKOUT_CENTS, Math.ceil(9645 / 2));
});

/* ---------------- Display == checkout ---------------- */

test("display amount equals checkout amount for the annual price", () => {
  const allAccess = getProduct(ALL_ACCESS_SLUG)!;
  const displayCents = allAccess.amountCents;
  const resolvedDefault = resolveCheckoutPrice(allAccess);
  assert.ok(resolvedDefault);
  assert.equal(resolvedDefault.amountCents, displayCents);
  assert.equal(resolvedDefault.amountCents, 9645);
  assert.equal(resolvedDefault.cadence, "annual");
  assert.equal(resolvedDefault.interval, "year");
  const resolvedAnnual = resolveCheckoutPrice(allAccess, "annual");
  assert.ok(resolvedAnnual);
  assert.equal(resolvedAnnual.amountCents, displayCents);
  assert.equal(formatPriceCents(resolvedAnnual.amountCents), "$96.45");
});

test("a monthly All-Access checkout resolution does not exist", () => {
  const allAccess = getProduct(ALL_ACCESS_SLUG)!;
  assert.equal(resolveCheckoutPrice(allAccess, "monthly"), null);
});

/* ---------------- Stripe env gating ---------------- */

test("with the annual Stripe price env set, annual is purchasable at 9645", async () => {
  const mod = await loadProducts({
    STRIPE_PRICE_ALL_ACCESS_ANNUAL: "price_annual_test",
  });
  const allAccess = mod.getProduct(mod.ALL_ACCESS_SLUG)!;
  const purchasable = mod.getPurchasableBillingCadencePrices(allAccess);
  assert.equal(purchasable.length, 1);
  assert.equal(purchasable[0].cadence, "annual");
  assert.equal(purchasable[0].amountCents, 9645);
  assert.equal(purchasable[0].stripePriceId, "price_annual_test");
  const resolved = mod.resolveCheckoutPrice(allAccess, "annual");
  assert.ok(resolved);
  assert.equal(resolved.amountCents, purchasable[0].amountCents);
  assert.equal(resolved.stripePriceId, "price_annual_test");
});

test("with the annual Stripe price env missing, annual is not purchasable", async () => {
  const mod = await loadProducts({
    STRIPE_PRICE_ALL_ACCESS_ANNUAL: undefined,
  });
  const allAccess = mod.getProduct(mod.ALL_ACCESS_SLUG)!;
  assert.deepEqual(mod.getPurchasableBillingCadencePrices(allAccess), []);
  // The canonical amount still resolves (display stays truthful); the
  // Stripe price ID is null so the route and pricing page gate on it.
  const resolved = mod.resolveCheckoutPrice(allAccess, "annual");
  assert.ok(resolved);
  assert.equal(resolved.amountCents, 9645);
  assert.equal(resolved.stripePriceId, null);
  assert.equal(allAccess.stripePriceId, null);
});

/* ---------------- Label and per-release stay not purchasable ---------------- */

test("Label is still planned and not purchasable", () => {
  const label = getProduct(LABEL_SLUG)!;
  assert.ok(label);
  assert.equal(label.availability, "planned");
  assert.equal(isPurchasableProduct(label), false);
  assert.equal(resolveCheckoutPrice(label), null);
  assert.deepEqual(getPurchasableBillingCadencePrices(label), []);
  const purchasableSubs = getPurchasableSubscriptionProducts().map((p) => p.slug);
  assert.ok(purchasableSubs.includes(ALL_ACCESS_SLUG));
  assert.ok(!purchasableSubs.includes(LABEL_SLUG));
});

test("per-release scaffold exists, is planned, and is not purchasable", () => {
  const perRelease = getProduct(PER_RELEASE_SLUG)!;
  assert.ok(perRelease, "per-release product entry exists in the canonical catalog");
  assert.equal(perRelease.billingModel, "one-time");
  assert.equal(perRelease.availability, "planned");
  assert.equal(isPurchasableProduct(perRelease), false);
  // Proposed price lives in code comments only; no live amount is set.
  assert.equal(perRelease.amountCents, 0);
  assert.equal(resolveCheckoutPrice(perRelease), null);
  assert.deepEqual(getPurchasableBillingCadencePrices(perRelease), []);
});

/* ---------------- Route and pricing page wiring (source) ---------------- */

test("checkout route resolves amounts through the single helper only", () => {
  const source = readFileSync("app/api/billing/checkout/route.ts", "utf8");
  assert.match(source, /resolveCheckoutPrice\(product, parsed\.data\.billingCadence\)/);
  assert.match(source, /unit_amount: resolved\.amountCents/);
  assert.ok(!source.includes("unit_amount: product.amountCents"));
  assert.ok(!source.includes("all_access_monthly"), "no monthly lookup key remains");
  // No hardcoded Stripe price ID anywhere in the route.
  assert.ok(!/"price_[A-Za-z0-9]+"/.test(source));
});

test("checkout route gates monthly and missing annual env gracefully", () => {
  const source = readFileSync("app/api/billing/checkout/route.ts", "utf8");
  assert.match(source, /billingCadence === "monthly"/);
  assert.match(source, /All-Access is billed annually\. There is no monthly All-Access plan\./);
  assert.match(source, /billingCadence === "annual" && !resolved\.stripePriceId/);
  assert.match(source, /Annual checkout is coming soon/);
  assert.match(source, /!isPurchasableProduct\(product\)/);
});

test("pricing page renders the single annual offer from canonical helpers", () => {
  const source = readFileSync("app/(marketing)/pricing/page.tsx", "utf8");
  assert.match(source, /formatPriceCents\(ALL_ACCESS_PRICE_CENTS\)/);
  assert.match(source, /\/year/);
  assert.match(source, /Annual checkout coming soon/);
  assert.match(source, /getPurchasableBillingCadencePrices/);
  assert.ok(!source.includes("$9.99"), "no old monthly price on the pricing page");
  assert.ok(!source.includes("2 months free"), "no savings framing against a removed monthly plan");
  assert.ok(!source.includes("billed separately"));
});
