import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { connectAccess, directChargeFeeCents } from "../lib/connect-authorization";

test("Connect ownership denies anonymous, unknown, cross-user and failed mappings", () => {
  assert.deepEqual(connectAccess(null, "owner"), { allowed: false, status: 401, error: "Authentication required." });
  assert.equal(connectAccess("owner", "owner").allowed, true);
  for (const owner of [null, "other-user"]) {
    const access = connectAccess("owner", owner);
    assert.equal(access.allowed, false);
    if (!access.allowed) assert.equal(access.status, 403);
  }
  const failure = connectAccess("owner", "owner", true);
  assert.equal(failure.allowed, false);
  if (!failure.allowed) assert.equal(failure.status, 503);
});

test("every management provider route checks stored ownership before Stripe", () => {
  for (const route of ["status", "onboard", "portal", "subscribe"]) {
    const source = readFileSync(`app/api/connect/accounts/[accountId]/${route}/route.ts`, "utf8");
    assert.ok(source.includes("await requireConnectOwner(accountId)"), route);
    assert.ok(source.indexOf("await requireConnectOwner(accountId)") < source.indexOf("const stripe = getStripeClient()"), route);
    assert.ok(source.includes("if (!access.allowed) return"), route);
  }
  const helper = readFileSync("lib/stripe-connect-auth.ts", "utf8");
  assert.match(helper, /getRequestUser\(\)/);
  assert.match(helper, /\.eq\("stripe_account_id", accountId\)/);
  assert.match(helper, /connectAccess\(user.id, data\?\.user_id/);
});

test("creator subscription never takes client price or creates fallback pricing", () => {
  const source = readFileSync("app/api/connect/accounts/[accountId]/subscribe/route.ts", "utf8");
  for (const forbidden of ["req.json()", "prices.list", "prices.create", "products.create", "price_placeholder", "unit_amount: 2900"]) assert.ok(!source.includes(forbidden), forbidden);
  assert.match(source, /process.env.STRIPE_SUBSCRIPTION_PRICE_ID/);
  assert.match(source, /status: 503/);
});

test("accounts and status have no demo or fake success fallback", () => {
  const accounts = readFileSync("app/api/connect/accounts/route.ts", "utf8");
  assert.ok(!accounts.includes("demo-user-artispreneur"));
  assert.ok(!accounts.includes("mockAccountId"));
  assert.equal((accounts.match(/if \(!user\)/g) ?? []).length, 2);
  assert.ok(!accounts.includes("return NextResponse.json({ accounts: [] })"));
  const status = readFileSync("app/api/connect/accounts/[accountId]/status/route.ts", "utf8");
  assert.ok(!status.includes("Offline Mock"));
  assert.ok(!status.includes("artist@artispreneur.com"));
});

test("creating products on a connected account requires its owner", () => {
  const source = readFileSync("app/api/connect/products/route.ts", "utf8");
  const post = source.slice(source.indexOf("export async function POST"), source.indexOf("export async function GET"));
  assert.ok(post.includes("await requireConnectOwner(accountId)"));
  assert.ok(post.indexOf("await requireConnectOwner(accountId)") < post.indexOf("const stripe = getStripeClient()"));
  assert.ok(post.includes("if (!access.allowed) return"));
});

test("storefront checkout takes price and platform fee from Stripe, never the buyer", () => {
  assert.equal(directChargeFeeCents(1000, 1), 100);
  assert.equal(directChargeFeeCents(2999, 3), 900);
  const source = readFileSync("app/api/connect/checkout/route.ts", "utf8");
  for (const forbidden of ["applicationFeeAmountCents: z", "unitAmountCents", "productName"]) assert.ok(!source.includes(forbidden), forbidden);
  assert.match(source, /stripe\.prices\.retrieve\(priceId, \{\}, \{ stripeAccount: accountId \}\)/);
  assert.match(source, /directChargeFeeCents\(price\.unit_amount, quantity\)/);
});

test("marketplace listings need a signed-in seller who owns the payout account", () => {
  const source = readFileSync("app/api/economy/services/route.ts", "utf8");
  const post = source.slice(source.indexOf("export async function POST"));
  assert.ok(!post.includes("demo-creator-artispreneur"));
  assert.ok(!post.includes("srv_local_"));
  assert.ok(post.indexOf("if (!user)") < post.indexOf("createServiceClient()"));
  assert.ok(post.indexOf("await requireConnectOwner(data.stripeAccountId)") < post.indexOf("createServiceClient()"));
});

test("the public marketplace never shows sample sellers or invented ratings", () => {
  const lib = readFileSync("lib/artist-economy.ts", "utf8");
  assert.ok(!lib.includes("SEED_MARKETPLACE_SERVICES"));
  for (const route of ["app/api/economy/services/route.ts", "app/api/economy/services/[id]/book/route.ts"]) {
    const source = readFileSync(route, "utf8");
    assert.ok(!source.includes("SEED_MARKETPLACE_SERVICES"), route);
    assert.ok(!/rating: \d/.test(source), route);
  }
});
