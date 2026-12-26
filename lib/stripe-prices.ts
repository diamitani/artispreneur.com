/**
 * Resolve Stripe prices by lookup key (server-only). Prices are created once
 * by `npm run stripe:sync` (scripts/stripe/sync-products.ts).
 *
 * LADDER SAFETY POLICY (Patrick's 2026-10-28 ladder: All-Access $20/mo,
 * Pro $200/mo, Label $25/seat/mo planned):
 * - Ladder subscription tiers are SYNCED-PRICE-ONLY. The checkout route
 *   resolves them by env Stripe price ID or by the lookup key below, and
 *   refuses the checkout (503, no Stripe call) when neither exists.
 *   It NEVER falls back to inline price_data for a ladder tier, so a
 *   missing or stale synced price can never silently become a charge.
 * - Inline price_data remains ONLY for one-time products (via
 *   oneTimeLineItem), where the amount is the canonical catalog amount
 *   for that product — never for a subscription tier.
 * - Lookup keys are the single source for the sync script and the
 *   checkout route; keep them identical in both places. The retired
 *   annual lookup key is deliberately absent: nothing in this
 *   codebase may resolve it.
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

/**
 * Display == checkout. True only when the Stripe price really is the amount we
 * show (unit_amount equals the canonical cents). A price we cannot read counts
 * as a mismatch, so a stale or unreadable price can never be charged under a
 * different advertised amount.
 */
export async function priceMatchesAmount(stripe: Stripe, priceId: string, amountCents: number): Promise<boolean> {
  try {
    const price = await stripe.prices.retrieve(priceId);
    return price.active && price.unit_amount === amountCents;
  } catch {
    return false;
  }
}

/**
 * Synced Stripe lookup key per purchasable ladder subscription tier.
 * These MUST match scripts/stripe/sync-products.ts exactly.
 * Label has no entry on purpose: it is sold per seat by its own branch of the
 * checkout route, only when LABEL_CHECKOUT_ENABLED is on.
 */
export const SUBSCRIPTION_TIER_LOOKUP_KEYS: Record<string, string> = {
  "all-access": "all_access_monthly",
  pro: "pro_monthly",
};

/** Label seat price (scripts/stripe/sync-products.ts). Charged times the number of seats. */
export const LABEL_SEAT_LOOKUP_KEY = "label_seat_monthly";

/** Lookup key for a ladder tier slug, or null when the slug is not a ladder tier. */
export function lookupKeyForSubscriptionSlug(slug: string): string | null {
  return SUBSCRIPTION_TIER_LOOKUP_KEYS[slug] ?? null;
}

/** True when the slug is a ladder subscription tier gated to synced prices only. */
export function isSyncedPriceOnlyTier(slug: string): boolean {
  return lookupKeyForSubscriptionSlug(slug) !== null;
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
