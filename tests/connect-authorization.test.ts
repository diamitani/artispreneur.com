import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { connectAccess } from "../lib/connect-authorization";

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
