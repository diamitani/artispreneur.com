/* Run with: npx tsx --conditions=react-server --test tests/stripe-tiers.test.ts
   (lib/stripe-tiers.ts imports "server-only", which throws under plain tsx.) */
import test from "node:test";
import assert from "node:assert/strict";
import { resolveSubscriptionTier } from "../lib/stripe-tiers";

/* Fake Stripe client: only subscriptions.retrieve is used. Each item's
   price carries an expanded product with a metadata.slug, mirroring what
   sync-stripe-products.ts stamps on real Prices. */
function fakeStripe(slugs: string[]) {
  return {
    subscriptions: {
      retrieve: async () => ({
        items: {
          data: slugs.map((slug) => ({
            quantity: 1,
            price: {
              id: `price_${slug}`,
              product: { deleted: false, metadata: { slug } },
            },
          })),
        },
      }),
    },
  } as never;
}

test("pro-only subscription resolves to pro (not null)", async () => {
  const resolved = await resolveSubscriptionTier(fakeStripe(["pro"]), "sub_pro");
  assert.equal(resolved.tier, "pro");
  assert.equal(resolved.seats, 1);
});

test("pro outranks all_access regardless of item order", async () => {
  const a = await resolveSubscriptionTier(fakeStripe(["all-access", "pro"]), "s1");
  assert.equal(a.tier, "pro");
  const b = await resolveSubscriptionTier(fakeStripe(["pro", "all-access"]), "s2");
  assert.equal(b.tier, "pro");
});

test("label still outranks pro", async () => {
  const resolved = await resolveSubscriptionTier(fakeStripe(["pro", "label"]), "s3");
  assert.equal(resolved.tier, "label");
});

test("all_access-only still resolves to all_access", async () => {
  const resolved = await resolveSubscriptionTier(fakeStripe(["all-access"]), "s4");
  assert.equal(resolved.tier, "all_access");
});
