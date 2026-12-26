// A Stripe event whose database write fails must be retried, not recorded as
// processed. Before 2026-12-03 the webhook logged the failed profiles/purchases
// write and answered 200 after inserting stripe_events, so Stripe's retry was
// skipped as a duplicate and the paid tier was lost.
import { test, mock, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

type Row = Record<string, unknown>;
const state = {
  events: new Set<string>(),
  failProfiles: false,
  profileUpdates: [] as Row[],
  purchases: [] as Row[],
};

function table(name: string) {
  return {
    insert: async (row: Row) => {
      if (name === "stripe_events") {
        const id = String(row.event_id);
        if (state.events.has(id)) return { error: { code: "23505", message: "duplicate" } };
        state.events.add(id);
      }
      return { error: null };
    },
    upsert: async (row: Row) => {
      if (name === "purchases") state.purchases.push(row);
      return { error: null };
    },
    update: (row: Row) => ({
      eq: async () => {
        if (name === "profiles") {
          if (state.failProfiles) return { error: { message: "connection reset" } };
          state.profileUpdates.push(row);
        }
        return { error: null };
      },
    }),
    delete: () => ({
      eq: async (_col: string, value: string) => {
        if (name === "stripe_events") state.events.delete(value);
        return { error: null };
      },
    }),
  };
}

let nextEvent: Record<string, unknown> = {};
mock.module("../lib/stripe.ts", {
  namedExports: {
    getStripe: () => ({ webhooks: { constructEvent: () => nextEvent } }),
    getWebhookSecret: () => "whsec_test_only",
  },
});
mock.module("../lib/supabase/server.ts", {
  namedExports: {
    createServiceClient: () => ({ from: (name: string) => table(name), rpc: async () => ({ error: null }) }),
    getRequestUser: async () => null,
  },
});

const { POST } = await import("../app/api/billing/webhook/route.ts");

function req() {
  return new NextRequest("https://www.artispreneur.com/api/billing/webhook", {
    method: "POST",
    body: "{}",
    headers: { "stripe-signature": "t=1,v1=test" },
  });
}

function allAccessCheckout(id: string) {
  return {
    id,
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_retry",
        mode: "subscription",
        payment_status: "paid",
        customer: "cus_test",
        subscription: "sub_test",
        amount_total: 2000,
        currency: "usd",
        metadata: { user_id: "11111111-1111-1111-1111-111111111111", product_slug: "all-access" },
      },
    },
  };
}

beforeEach(() => {
  state.events.clear();
  state.failProfiles = false;
  state.profileUpdates.length = 0;
  state.purchases.length = 0;
});

test("failed tier write returns 500 and releases the dedupe claim", async () => {
  nextEvent = allAccessCheckout("evt_fail_then_retry");
  state.failProfiles = true;
  const res = await POST(req());
  assert.equal(res.status, 500);
  assert.equal(state.events.has("evt_fail_then_retry"), false, "claim must be released so the retry is processed");
  assert.equal(state.profileUpdates.length, 0);
});

test("Stripe's retry of the same event grants the tier once the database is back", async () => {
  nextEvent = allAccessCheckout("evt_fail_then_retry");
  state.failProfiles = true;
  assert.equal((await POST(req())).status, 500);
  state.failProfiles = false;
  const retry = await POST(req());
  assert.equal(retry.status, 200);
  assert.equal(state.profileUpdates.length, 1);
  assert.equal(state.profileUpdates[0].tier, "all_access");
  assert.equal(state.purchases.length, 1);
});

test("a processed event is still deduplicated", async () => {
  nextEvent = allAccessCheckout("evt_once");
  assert.equal((await POST(req())).status, 200);
  const again = await POST(req());
  assert.equal(again.status, 200);
  assert.deepEqual(await again.json(), { received: true, duplicate: true });
  assert.equal(state.profileUpdates.length, 1);
});

test("subscription.deleted write failure is retried too", async () => {
  nextEvent = { id: "evt_cancel", type: "customer.subscription.deleted", data: { object: { id: "sub_test" } } };
  state.failProfiles = true;
  assert.equal((await POST(req())).status, 500);
  assert.equal(state.events.has("evt_cancel"), false);
});

test("card setup, connect charges, and creator subscriptions are not product checkouts", async () => {
  const cases = [
    { id: "evt_setup", type: "checkout.session.completed", data: { object: { id: "cs_setup", mode: "setup", metadata: { purpose: "artispreneur_saved_card", supabase_user_id: "11111111-1111-1111-1111-111111111111" } } } },
    { id: "evt_direct", type: "checkout.session.completed", account: "acct_123", data: { object: { id: "cs_direct", mode: "payment", metadata: { kind: "connect_direct_charge", stripe_account_id: "acct_123" } } } },
    { id: "evt_creator", type: "checkout.session.completed", data: { object: { id: "cs_creator", mode: "subscription", metadata: { kind: "connect_platform_subscription", user_id: "11111111-1111-1111-1111-111111111111" } } } },
  ];
  for (const event of cases) {
    nextEvent = event;
    const res = await POST(req());
    assert.equal(res.status, 200, event.id);
  }
  assert.equal(state.profileUpdates.length, 0);
  assert.equal(state.purchases.length, 0);
});

test("a Label checkout records the seats that were bought", async () => {
  const event = allAccessCheckout("evt_label");
  Object.assign(event.data.object, { amount_total: 20000, metadata: { ...event.data.object.metadata, product_slug: "label", seats: "8" } });
  nextEvent = event;
  assert.equal((await POST(req())).status, 200);
  assert.deepEqual([state.profileUpdates[0].tier, state.profileUpdates[0].subscription_seats], ["label", 8]);
  nextEvent = allAccessCheckout("evt_not_label");
  assert.equal((await POST(req())).status, 200);
  assert.equal(state.profileUpdates[1].subscription_seats, 1);
});
