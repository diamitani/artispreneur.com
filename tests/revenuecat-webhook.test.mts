// RevenueCat webhook: exact entitlement, account ids only, Stripe owns the
// tier, no invented prices, failed writes are retried.
import { test, mock, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

type Row = Record<string, unknown>;
const USER = "11111111-1111-1111-1111-111111111111";
const state = {
  profile: null as Row | null,
  updates: [] as Row[],
  purchases: [] as Row[],
  failWrites: false,
};

mock.module("../lib/supabase/server.ts", {
  namedExports: {
    createServiceClient: () => ({
      from: (name: string) => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.profile, error: null }) }) }),
        upsert: async (row: Row) => {
          if (state.failWrites) return { error: { message: "down" } };
          if (name === "purchases") state.purchases.push(row);
          return { error: null };
        },
        update: (row: Row) => ({
          eq: async () => {
            if (state.failWrites) return { error: { message: "down" } };
            state.updates.push(row);
            return { error: null };
          },
        }),
      }),
    }),
  },
});

process.env.REVENUECAT_WEBHOOK_SECRET = "rc_test_secret";
const { POST } = await import("../app/api/billing/webhook/revenuecat/route.ts");

function send(event: Row) {
  return POST(new NextRequest("https://www.artispreneur.com/api/billing/webhook/revenuecat", {
    method: "POST",
    headers: { authorization: "Bearer rc_test_secret", "content-type": "application/json" },
    body: JSON.stringify({ event }),
  }));
}

function event(type: string, extra: Row = {}): Row {
  return {
    id: "6f1e7c1a-1d2b-4c3d-8e9f-0a1b2c3d4e5f",
    type,
    app_user_id: USER,
    product_id: "monthly",
    entitlement_ids: ["artispreneur_pro"],
    price_in_purchased_currency: 20,
    currency: "USD",
    ...extra,
  };
}

beforeEach(() => {
  state.profile = { tier: "free", subscription_status: null, stripe_subscription_id: null };
  state.updates.length = 0;
  state.purchases.length = 0;
  state.failWrites = false;
});

test("product names alone never grant a tier", async () => {
  const res = await send(event("INITIAL_PURCHASE", { entitlement_ids: [], product_id: "pro_monthly_lifetime" }));
  assert.equal(res.status, 200);
  assert.equal(state.updates.length, 0);
  assert.equal(state.purchases.length, 0);
});

test("anonymous RevenueCat ids grant nothing", async () => {
  const res = await send(event("INITIAL_PURCHASE", { app_user_id: "$RCAnonymousID:abc" }));
  assert.equal(res.status, 200);
  assert.equal(state.updates.length, 0);
});

test("a real purchase records the reported price and raises free to All-Access", async () => {
  assert.equal((await send(event("INITIAL_PURCHASE"))).status, 200);
  assert.equal(state.purchases[0].amount_cents, 2000);
  assert.equal(state.updates[0].tier, "all_access");
});

test("a missing price is never invented", async () => {
  assert.equal((await send(event("RENEWAL", { price_in_purchased_currency: undefined }))).status, 200);
  assert.equal(state.purchases.length, 0);
});

test("a Pro user is not lowered to All-Access", async () => {
  state.profile = { tier: "pro", subscription_status: "active", stripe_subscription_id: "sub_live" };
  assert.equal((await send(event("RENEWAL"))).status, 200);
  assert.equal(state.updates.length, 0);
});

test("expiration never downgrades a live Stripe subscriber", async () => {
  state.profile = { tier: "all_access", subscription_status: "active", stripe_subscription_id: "sub_live" };
  assert.equal((await send(event("EXPIRATION"))).status, 200);
  assert.equal(state.updates.length, 0);
});

test("expiration downgrades a RevenueCat-only member", async () => {
  state.profile = { tier: "all_access", subscription_status: "active", stripe_subscription_id: null };
  assert.equal((await send(event("EXPIRATION"))).status, 200);
  assert.equal(state.updates[0].tier, "free");
});

test("a failed write answers 500 so RevenueCat retries", async () => {
  state.failWrites = true;
  assert.equal((await send(event("INITIAL_PURCHASE"))).status, 500);
});
