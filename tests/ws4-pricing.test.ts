import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import {
  ALL_ACCESS_MINIMUM_CHECKOUT_CENTS,
  ALL_ACCESS_MONTHLY_PRICE_CENTS,
  ALL_ACCESS_PRICE_CENTS,
  ALL_ACCESS_SLUG,
  LABEL_MONTHLY_PRICE_CENTS,
  LABEL_PRICE_CENTS,
  LABEL_SLUG,
  PRO_MONTHLY_PRICE_CENTS,
  PRO_PRICE_CENTS,
  PRO_SLUG,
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

/* ---------------- Canonical monthly ladder prices ---------------- */

test("All-Access canonical price is $9.99 per month and nothing else", () => {
  assert.equal(ALL_ACCESS_PRICE_CENTS, 999);
  assert.equal(ALL_ACCESS_MONTHLY_PRICE_CENTS, 999);
  assert.equal(formatPriceCents(ALL_ACCESS_PRICE_CENTS), "$9.99");
  const allAccess = getProduct(ALL_ACCESS_SLUG)!;
  assert.ok(allAccess);
  assert.equal(allAccess.amountCents, 999);
  assert.equal(allAccess.billingModel, "subscription");
  assert.equal(isPurchasableProduct(allAccess), true);
});

test("Pro canonical price is $200 per month, subscription, available", () => {
  assert.equal(PRO_SLUG, "pro");
  assert.equal(PRO_PRICE_CENTS, 20000);
  assert.equal(PRO_MONTHLY_PRICE_CENTS, 20000);
  assert.equal(formatPriceCents(PRO_PRICE_CENTS), "$200");
  const pro = getProduct(PRO_SLUG)!;
  assert.ok(pro);
  assert.equal(pro.amountCents, 20000);
  assert.equal(pro.billingModel, "subscription");
  assert.equal(pro.availability, "available");
  assert.equal(isPurchasableProduct(pro), true);
});

test("Label planned price is $25 per seat per month, still not purchasable", () => {
  assert.equal(LABEL_SLUG, "label");
  assert.equal(LABEL_PRICE_CENTS, 2500);
  assert.equal(LABEL_MONTHLY_PRICE_CENTS, 2500);
  assert.equal(formatPriceCents(LABEL_PRICE_CENTS), "$25");
  const label = getProduct(LABEL_SLUG)!;
  assert.ok(label);
  assert.equal(label.amountCents, 2500);
  assert.equal(label.billingModel, "subscription");
  assert.equal(label.availability, "planned");
  assert.equal(isPurchasableProduct(label), false);
  assert.equal(resolveCheckoutPrice(label), null);
  assert.deepEqual(getPurchasableBillingCadencePrices(label), []);
});

test("no annual-only constants survive: the old annual API is gone", () => {
  const source = readFileSync("lib/products.ts", "utf8");
  assert.ok(!source.includes("ALL_ACCESS_ANNUAL_PRICE_CENTS"), "annual constant removed, not renamed");
  assert.ok(!source.includes("ALL_ACCESS_EFFECTIVE_MONTHLY_CENTS"), "effective-monthly framing removed");
  assert.ok(!source.includes("STRIPE_PRICE_ALL_ACCESS_ANNUAL"), "old annual env var is never read");
  assert.ok(!source.includes("all_access_annual"), "old annual lookup key is never referenced");
  assert.ok(!source.includes("9900"), "no $99 figure remains in the canonical catalog");
  assert.ok(!source.includes("96.45"), "no $96.45 figure remains in the canonical catalog");
  assert.ok(!source.includes("$99/year"), "no annual figure remains in the canonical catalog");
});

test("each ladder tier exposes exactly one purchase variant: monthly", () => {
  for (const [slug, cents] of [[ALL_ACCESS_SLUG, 999], [PRO_SLUG, 20000]] as const) {
    const product = getProduct(slug)!;
    const variants = getBillingCadencePrices(product);
    assert.equal(variants.length, 1);
    assert.equal(variants[0].cadence, "monthly");
    assert.equal(variants[0].amountCents, cents);
    assert.equal(getBillingCadencePrice(product, "annual"), undefined);
  }
  const label = getProduct(LABEL_SLUG)!;
  const labelVariants = getBillingCadencePrices(label);
  assert.equal(labelVariants.length, 1);
  assert.equal(labelVariants[0].cadence, "monthly");
  assert.equal(labelVariants[0].amountCents, 2500);
  assert.equal(labelVariants[0].availability, "planned");
});

test("discount floor for WS4b is half the canonical monthly price", () => {
  assert.equal(ALL_ACCESS_MINIMUM_CHECKOUT_CENTS, 500);
  assert.equal(ALL_ACCESS_MINIMUM_CHECKOUT_CENTS, Math.ceil(999 / 2));
});

/* ---------------- Display == checkout ---------------- */

test("display amount equals checkout amount for the monthly prices", () => {
  for (const [slug, cents, interval] of [[ALL_ACCESS_SLUG, 999, "month"], [PRO_SLUG, 20000, "month"]] as const) {
    const product = getProduct(slug)!;
    const resolvedDefault = resolveCheckoutPrice(product);
    assert.ok(resolvedDefault);
    assert.equal(resolvedDefault.amountCents, product.amountCents);
    assert.equal(resolvedDefault.amountCents, cents);
    assert.equal(resolvedDefault.cadence, "monthly");
    assert.equal(resolvedDefault.interval, interval);
    const resolvedMonthly = resolveCheckoutPrice(product, "monthly");
    assert.ok(resolvedMonthly);
    assert.equal(resolvedMonthly.amountCents, cents);
  }
  assert.equal(formatPriceCents(resolveCheckoutPrice(getProduct(ALL_ACCESS_SLUG)!, "monthly")!.amountCents), "$9.99");
  assert.equal(formatPriceCents(resolveCheckoutPrice(getProduct(PRO_SLUG)!, "monthly")!.amountCents), "$200");
});

test("an annual checkout resolution does not exist for any ladder tier", () => {
  assert.equal(resolveCheckoutPrice(getProduct(ALL_ACCESS_SLUG)!, "annual"), null);
  assert.equal(resolveCheckoutPrice(getProduct(PRO_SLUG)!, "annual"), null);
  assert.equal(resolveCheckoutPrice(getProduct(LABEL_SLUG)!, "annual"), null);
});

/* ---------------- Stripe env gating ---------------- */

test("with the monthly Stripe price env set, monthly is purchasable at the ladder price", async () => {
  const mod = await loadProducts({
    STRIPE_PRICE_ALL_ACCESS_MONTHLY: "price_monthly_test",
    STRIPE_PRICE_PRO_MONTHLY: "price_pro_test",
  });
  const allAccess = mod.getProduct(mod.ALL_ACCESS_SLUG)!;
  const purchasable = mod.getPurchasableBillingCadencePrices(allAccess);
  assert.equal(purchasable.length, 1);
  assert.equal(purchasable[0].cadence, "monthly");
  assert.equal(purchasable[0].amountCents, 999);
  assert.equal(purchasable[0].stripePriceId, "price_monthly_test");
  const resolved = mod.resolveCheckoutPrice(allAccess, "monthly");
  assert.ok(resolved);
  assert.equal(resolved.amountCents, purchasable[0].amountCents);
  assert.equal(resolved.stripePriceId, "price_monthly_test");
  const pro = mod.getProduct(mod.PRO_SLUG)!;
  const proResolved = mod.resolveCheckoutPrice(pro, "monthly");
  assert.ok(proResolved);
  assert.equal(proResolved.amountCents, 20000);
  assert.equal(proResolved.stripePriceId, "price_pro_test");
});

test("with the monthly Stripe price env missing, monthly is not purchasable", async () => {
  const mod = await loadProducts({
    STRIPE_PRICE_ALL_ACCESS_MONTHLY: undefined,
    STRIPE_PRICE_PRO_MONTHLY: undefined,
  });
  const allAccess = mod.getProduct(mod.ALL_ACCESS_SLUG)!;
  assert.deepEqual(mod.getPurchasableBillingCadencePrices(allAccess), []);
  // The canonical amount still resolves (display stays truthful); the
  // Stripe price ID is null so the route gates on it (503, no charge).
  const resolved = mod.resolveCheckoutPrice(allAccess, "monthly");
  assert.ok(resolved);
  assert.equal(resolved.amountCents, 999);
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
  assert.ok(purchasableSubs.includes(PRO_SLUG));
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

/* ---------------- Route wiring (source) ---------------- */

test("checkout route resolves amounts through the single helper only", () => {
  const source = readFileSync("app/api/billing/checkout/route.ts", "utf8");
  assert.match(source, /resolveCheckoutPrice\(product, parsed\.data\.billingCadence\)/);
  assert.match(source, /unit_amount: resolved\.amountCents/);
  assert.ok(!source.includes("unit_amount: product.amountCents"));
  // No hardcoded Stripe price ID anywhere in the route.
  assert.ok(!/"price_[A-Za-z0-9]+"/.test(source));
});

test("checkout route rejects annual and gates missing synced prices for ladder tiers", () => {
  const source = readFileSync("app/api/billing/checkout/route.ts", "utf8");
  assert.match(source, /billingCadence === "annual"/);
  assert.match(source, /is billed monthly\. There is no annual/);
  assert.match(source, /isSyncedPriceOnlyTier\(slug\) && !syncedPrice/);
  assert.match(source, /checkout is not available yet: its Stripe price has not been created/);
  assert.match(source, /!isPurchasableProduct\(product\)/);
  // Synced-price-only: no inline fallback path for a ladder tier.
  assert.ok(!source.includes("all_access_annual"), "old annual lookup key is gone from the route");
});

test("checkout route resolves ladder tiers by monthly lookup key", () => {
  const source = readFileSync("app/api/billing/checkout/route.ts", "utf8");
  assert.match(source, /lookupKeyForSubscriptionSlug\(slug\)/);
  const prices = readFileSync("lib/stripe-prices.ts", "utf8");
  assert.match(prices, /"all-access": "all_access_monthly"/);
  assert.match(prices, /pro: "pro_monthly"/);
  assert.ok(!prices.includes("all_access_annual"));
});

test("sync script creates exactly the ladder prices", () => {
  const source = readFileSync("scripts/stripe/sync-products.ts", "utf8");
  assert.match(source, /lookupKey: "all_access_monthly"/);
  assert.match(source, /lookupKey: "pro_monthly"/);
  assert.match(source, /lookupKey: "label_seat_monthly"/);
  assert.ok(!source.includes("all_access_annual"), "sync script never creates the retired annual price");
  assert.ok(!source.includes('recurring: "year"'), "no yearly recurring price is synced");
});

/* NOTE: pricing-page copy assertions live with WS1 (they own
   app/(marketing)/pricing/page.tsx). This file asserts the checkout
   contract only, so page rewrites cannot silently break WS4. */
