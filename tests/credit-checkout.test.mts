import { test, mock, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
let enabled = false;
let user: { id: string; email: string } | null = { id: "qa-user", email: "qa@example.test" };
let stripeOk = true;
const calls: Record<string, unknown>[] = [];
mock.module("../lib/supabase/server.ts", { namedExports: { getRequestUser: async () => user } });
mock.module("../lib/credits/server.ts", { namedExports: { creditsEnabled: () => enabled } });
mock.module("../lib/rate-limit.ts", { namedExports: { checkEndpointRateLimit: async () => ({ allowed: true }) } });
mock.module("../lib/analytics/posthog-server.ts", { namedExports: { trackAndFlush: async () => {} } });
mock.module("../lib/stripe.ts", { namedExports: { getStripe: () => stripeOk ? { checkout: { sessions: { create: async (params: Record<string, unknown>) => { calls.push(params); return { url: "https://checkout.stripe.com/c/pay/cs_test_mock_only" }; } } } } : null } });
const { POST } = await import("../app/api/credits/checkout/route.ts");
function req(packId: string) { return new NextRequest("https://www.artispreneur.com/api/credits/checkout", { method: "POST", body: JSON.stringify({ packId }), headers: { "Content-Type": "application/json" } }); }
beforeEach(() => { enabled = false; stripeOk = true; user = { id: "qa-user", email: "qa@example.test" }; calls.length = 0; });
test("disabled credit sales never call Stripe", async () => { assert.equal((await POST(req("pack-5"))).status, 503); assert.equal(calls.length, 0); });
test("all approved packs produce exact one-time USD checkout, not a stale synced price", async () => {
  enabled = true;
  for (const [id, amount] of [["pack-5", 500], ["pack-20", 2000], ["pack-50", 5000]] as const) {
    assert.equal((await POST(req(id))).status, 200);
    const call = calls.at(-1)!;
    assert.equal(call.mode, "payment");
    assert.deepEqual(call.metadata, { user_id: "qa-user", kind: "credit_pack", pack_id: id });
    const line = (call.line_items as { price_data: { currency: string; unit_amount: number }; quantity: number }[])[0];
    assert.equal(line.price_data.currency, "usd"); assert.equal(line.price_data.unit_amount, amount); assert.equal(line.quantity, 1);
  }
});
test("signed-out, invalid pack and missing Stripe all fail without checkout", async () => {
  enabled = true; user = null; assert.equal((await POST(req("pack-5"))).status, 401);
  user = { id: "qa-user", email: "qa@example.test" }; assert.equal((await POST(req("unknown"))).status, 422);
  stripeOk = false; assert.equal((await POST(req("pack-5"))).status, 503); assert.equal(calls.length, 0);
});
