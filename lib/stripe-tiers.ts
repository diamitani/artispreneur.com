/**
 * Resolve a Stripe subscription to an Artispreneur tier + seat count.
 *
 * WAF reliability: the webhook must stay correct even when a subscriber
 * upgrades/downgrades through the Stripe Customer Portal (no checkout
 * session involved). So on `customer.subscription.updated` we re-derive the
 * tier from the subscription's own line items instead of trusting stored
 * state.
 *
 * Mapping strategy (in order):
 *  1. Each item's price → product → metadata.slug → tierForProductSlug.
 *     (sync-stripe-products.ts stamps metadata.slug on every Price.)
 *  2. Fallback: match price.id against the local catalog's stripePriceId.
 *  3. Fallback: keep the currently stored tier (never downgrade blindly).
 *
 * Seats: sum of quantities on items that map to the Label tier (default 1).
 * Never throws — returns null tier on total failure so the caller can keep
 * existing state and log loudly.
 */
import "server-only";
import type Stripe from "stripe";
import { getProduct, PRODUCTS } from "./products";
import { tierAtLeast, tierForProductSlug, type Tier } from "./tiers";

export interface ResolvedSubscription {
  tier: Tier | null;
  seats: number;
}

function tierFromProductMetadata(
  product: string | Stripe.Product | Stripe.DeletedProduct | null | undefined,
): Tier | null {
  if (!product || typeof product === "string" || product.deleted) return null;
  const slug = product.metadata?.slug;
  return typeof slug === "string" ? tierForProductSlug(slug) : null;
}

function tierFromPriceId(priceId: string): Tier | null {
  const product = PRODUCTS.find((p) => p.stripePriceId === priceId);
  return product ? tierForProductSlug(product.slug) : null;
}

export async function resolveSubscriptionTier(
  stripe: Stripe,
  subscriptionId: string,
): Promise<ResolvedSubscription> {
  try {
    const sub = await stripe.subscriptions.retrieve(subscriptionId, {
      expand: ["items.data.price.product"],
    });
    let tier: Tier | null = null;
    let seats = 1;
    let labelSeats = 0;

    for (const item of sub.items.data) {
      const price = item.price;
      const mapped =
        tierFromProductMetadata(price.product) ?? tierFromPriceId(price.id);
      // Highest-ranked tier wins (free 0 < all_access 1 < pro 2 < label 3),
      // so a Pro item is never dropped and never downgraded by a later
      // All-Access item. Label seats are summed separately.
      if (mapped === "label") {
        labelSeats += item.quantity ?? 1;
      }
      if (mapped && (!tier || tierAtLeast(mapped, tier))) {
        tier = mapped;
      } else if (!mapped) {
        // Unknown price on the subscription — check the canonical catalog
        // by product slug as a last resort before giving up on the item.
        const bySlug = price.product &&
          typeof price.product !== "string" && !price.product.deleted
          ? getProduct(price.product.metadata?.slug ?? "")
          : undefined;
        const slugTier = bySlug ? tierForProductSlug(bySlug.slug) : null;
        if (slugTier === "label") {
          labelSeats += item.quantity ?? 1;
        }
        if (slugTier && (!tier || tierAtLeast(slugTier, tier))) {
          tier = slugTier;
        }
      }
    }

    if (tier === "label") seats = Math.max(1, labelSeats);
    return { tier, seats };
  } catch (err) {
    console.error(
      "[stripe-tiers] failed to resolve subscription",
      subscriptionId,
      err instanceof Error ? err.message : "unknown error",
    );
    return { tier: null, seats: 1 };
  }
}
