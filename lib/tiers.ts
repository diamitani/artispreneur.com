/**
 * Subscription tier model (Phase 2 — pricing realignment).
 *
 * Patrick's locked pricing (2026-09-18):
 *   free       $0            — artist ID: profile, business-reg wizard,
 *                              directory browsing, Academy previews,
 *                              one free preview per service.
 *   all_access $9.99/month  — all 7 team agents, 5x token capacity,
 *                              directory CSV export, full Academy. Monthly,
 *                              cancel anytime (updated 2026-10-03). Token usage billed
 *                              separately. Artist Shop skills are free for members.
 *   label      $99/mo/seat  — everything in All-Access, plus the multi-artist
 *                              roster dashboard, team seats, consolidated
 *                              royalty analytics. Stripe subscription quantity
 *                              = artist seat count.
 *
 * Tiers are ordered: every higher tier includes everything below it.
 * Persisted on profiles.tier (migration 008). Fail closed: unknown or
 * missing tier reads as "free".
 */

import { ALL_ACCESS_SLUG, LABEL_SLUG } from "./products";

export type Tier = "free" | "all_access" | "label";

const TIER_RANK: Record<Tier, number> = {
  free: 0,
  all_access: 1,
  label: 2,
};

const VALID_TIERS: ReadonlySet<string> = new Set(["free", "all_access", "label"]);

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
  if (slug === LABEL_SLUG) return "label";
  return null;
}

/** Human-readable tier name for UI. */
export function tierDisplayName(tier: Tier): string {
  switch (tier) {
    case "all_access":
      return "All-Access";
    case "label":
      return "Label";
    default:
      return "Free";
  }
}
