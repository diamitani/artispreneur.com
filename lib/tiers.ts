/**
 * Subscription tier model (Phase 2 — pricing realignment).
 *
 * Pricing ladder (Patrick, 2026-10-28; supersedes all prior pricing):
 *   free       $0            : artist ID: profile, business-reg wizard,
 *                              directory browsing, Academy previews,
 *                              one free preview per service.
 *   all_access $9.99/month : all 7 team agents, 5x token capacity,
 *                              directory CSV export, full Academy. Billed
 *                              monthly, cancel anytime. Token usage billed
 *                              separately. Artist Shop skills are free for members.
 *   pro        $200/month : everything in All-Access, plus higher limits
 *                              (20x token capacity, up from 5x on
 *                              All-Access), priority processing and expanded
 *                              allowances. Billed monthly, cancel anytime.
 *                              No unrelated entitlements are added here.
 *   label      $25/month per seat : everything in Pro, plus the
 *                              multi-artist roster dashboard, team seats,
 *                              consolidated royalty analytics. Planned and
 *                              waitlist only, not available for purchase.
 *                              Stripe subscription quantity
 *                              = artist seat count.
 *
 * Tiers are ordered: every higher tier includes everything below it, so
 * every gate that checks tierAtLeast(tier, "all_access") passes for Pro
 * and Label, and every gate that checks "label" still requires Label.
 * Persisted on profiles.tier (migration 008). Fail closed: unknown or
 * missing tier reads as "free".
 * NOTE (WS3, 2026-10-28): migration 008's check constraint still lists
 * only ('free', 'all_access', 'label'). A new additive migration adding
 * 'pro' is required before a Pro webhook write can succeed; see WS3 report.
 * Code mapping below is complete, the DB constraint is the blocker.
 */

import { ALL_ACCESS_SLUG, LABEL_SLUG, PRO_SLUG } from "./products";

export type Tier = "free" | "all_access" | "pro" | "label";

/**
 * Pricing ladder in cents (Patrick, 2026-10-28; all billed monthly).
 * These constants describe the ladder for machine surfaces in this
 * workstream. The Stripe product/price records themselves are WS4 owned
 * (lib/products.ts, lib/stripe-prices.ts) and must match these figures.
 */
export const FREE_PRICE_CENTS = 0;
export const ALL_ACCESS_MONTHLY_PRICE_CENTS = 999;
export const PRO_MONTHLY_PRICE_CENTS = 20000;
export const LABEL_MONTHLY_PRICE_PER_SEAT_CENTS = 2500;

const TIER_RANK: Record<Tier, number> = {
  free: 0,
  all_access: 1,
  pro: 2,
  label: 3,
};

const VALID_TIERS: ReadonlySet<string> = new Set(["free", "all_access", "pro", "label"]);

/** Coerce an unknown DB value to a Tier. Fail closed → "free". */
export function asTier(value: unknown): Tier {
  return typeof value === "string" && VALID_TIERS.has(value)
    ? (value as Tier)
    : "free";
}

/** True when `tier` includes everything `required` includes. */
export function tierAtLeast(tier: Tier, required: Tier): boolean {
  return TIER_RANK[tier] >= TIER_RANK[required];
}

/**
 * Map a subscription product slug to its tier.
 * Returns null for one-time products (they grant no tier).
 */
export function tierForProductSlug(slug: string): Tier | null {
  if (slug === ALL_ACCESS_SLUG) return "all_access";
  if (slug === PRO_SLUG) return "pro";
  if (slug === LABEL_SLUG) return "label";
  return null;
}

/** Human-readable tier name for UI. */
export function tierDisplayName(tier: Tier): string {
  switch (tier) {
    case "all_access":
      return "All-Access";
    case "pro":
      return "Pro";
    case "label":
      return "Label";
    default:
      return "Free";
  }
}
