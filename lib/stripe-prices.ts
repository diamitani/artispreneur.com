/**
 * Resolve Stripe prices by lookup key (server-only). Prices are created once
 * by `npm run stripe:sync` (scripts/stripe/sync-products.ts); until then
 * checkout falls back to inline price_data with the same amount.
 */
import "server-only";
import type Stripe from "stripe";

const cache = new Map<string, { id: string | null; at: number }>();
const TTL_MS = 5 * 60_000;

export async function priceIdForLookupKey(stripe: Stripe, lookupKey: string): Promise<string | null> {
  const hit = cache.get(lookupKey);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.id;
  try {
    const { data } = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
    const id = data[0]?.id ?? null;
    cache.set(lookupKey, { id, at: Date.now() });
    return id;
  } catch {
    return null;
  }
}

/** A one-time checkout line item: the synced Stripe price, or inline data with the same amount. */
export async function oneTimeLineItem(
  stripe: Stripe, lookupKey: string, name: string, amountCents: number,
): Promise<Stripe.Checkout.SessionCreateParams.LineItem> {
  const price = await priceIdForLookupKey(stripe, lookupKey);
  return price
    ? { price, quantity: 1 }
    : { price_data: { currency: "usd", product_data: { name }, unit_amount: amountCents }, quantity: 1 };
}
