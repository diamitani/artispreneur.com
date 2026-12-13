// Checkout return pages may say "paid" only when Stripe confirms the session.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isCheckoutSessionId, verifyCheckoutSession } from "../lib/checkout-verification";

function fakeStripe(session: Record<string, unknown> | Error, seen: unknown[] = []) {
  return {
    checkout: {
      sessions: {
        retrieve: async (...args: unknown[]) => {
          seen.push(args);
          if (session instanceof Error) throw session;
          return session;
        },
      },
    },
  } as never;
}

test("typed or mock session ids are never treated as payments", async () => {
  for (const id of [undefined, "", "anything", "cs_test_mock_123x!", "cs_mock_economy_1"]) {
    assert.equal((await verifyCheckoutSession(fakeStripe({ status: "complete", payment_status: "paid" }), id)).state, "not_found", String(id));
  }
  assert.equal(isCheckoutSessionId("cs_live_a1B2"), true);
});

test("paid only when Stripe says complete and paid", async () => {
  const paid = await verifyCheckoutSession(fakeStripe({ status: "complete", payment_status: "paid", amount_total: 1999, currency: "usd" }), "cs_test_abc");
  assert.deepEqual(paid, { state: "paid", amountTotal: 1999, currency: "usd" });
  const open = await verifyCheckoutSession(fakeStripe({ status: "open", payment_status: "unpaid" }), "cs_test_abc");
  assert.equal(open.state, "pending");
  const unpaid = await verifyCheckoutSession(fakeStripe({ status: "complete", payment_status: "unpaid" }), "cs_test_abc");
  assert.equal(unpaid.state, "pending");
});

test("unknown session and missing Stripe are honest states", async () => {
  assert.equal((await verifyCheckoutSession(fakeStripe(new Error("No such checkout.session")), "cs_test_abc")).state, "not_found");
  assert.equal((await verifyCheckoutSession(null, "cs_test_abc")).state, "unavailable");
});

test("connect sessions are read on the connected account", async () => {
  const seen: unknown[] = [];
  await verifyCheckoutSession(fakeStripe({ status: "complete", payment_status: "paid" }, seen), "cs_test_abc", "acct_123");
  assert.deepEqual((seen[0] as unknown[])[2], { stripeAccount: "acct_123" });
  assert.equal((await verifyCheckoutSession(fakeStripe({}), "cs_test_abc", "not-an-account")).state, "not_found");
});

test("return pages verify server-side and carry no mock defaults", () => {
  for (const file of [
    "app/(marketing)/billing/success/page.tsx",
    "app/connect/storefront/[accountId]/success/page.tsx",
    "app/economy/orders/confirmed/page.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.match(src, /verifyCheckoutSession/, file);
    assert.doesNotMatch(src, /"use client"/, file);
    assert.doesNotMatch(src, /cs_test_mock|demo=true/, file);
  }
});

test("product checkouts carry user_id and product_slug; other checkouts are tagged so the webhook can tell them apart", () => {
  const billing = readFileSync("app/api/billing/checkout/route.ts", "utf8");
  assert.match(billing, /metadata: \{ user_id: user\.id, product_slug: product\.slug/);
  assert.match(billing, /subscription_data: \{ metadata: \{ user_id: user\.id, product_slug: product\.slug/);
  const connect = readFileSync("lib/stripe-connect.ts", "utf8");
  assert.match(connect, /kind: "connect_direct_charge"/);
  assert.match(connect, /kind: "connect_platform_subscription", user_id: userId/);
  const subscribe = readFileSync("app/api/connect/accounts/[accountId]/subscribe/route.ts", "utf8");
  assert.match(subscribe, /userId: user\.id/);
  const webhook = readFileSync("app/api/billing/webhook/route.ts", "utf8");
  assert.match(webhook, /isOutsideProductCheckout/);
  assert.match(webhook, /session\.mode === "setup"/);
});

test("payment APIs never answer with mock checkouts or demo products", () => {
  for (const file of [
    "app/api/connect/checkout/route.ts",
    "app/api/connect/products/route.ts",
    "app/api/economy/services/[id]/book/route.ts",
    "app/connect/storefront/[accountId]/page.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.doesNotMatch(src, /mockCheckoutUrl|mockProduct|isMock|cs_mock_|cs_test_mock|prod_demo_|price_demo_/, file);
  }
});
