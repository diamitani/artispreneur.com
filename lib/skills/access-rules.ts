/**
 * Pure access rule engine for skills.
 * Shared across chat agent, billing, and UI to ensure consistent entitlement checks.
 *
 * Core invariant (HubSpot for Artists Redesign Plan):
 * Free skills ($0) never block and never lock after the first run.
 */

import { PRODUCTS } from "@/lib/products";
import { tierAtLeast, type Tier } from "@/lib/tiers";

export interface SkillAccessParams {
  tier: Tier;
  purchasedSlugs: string[];
  runsRemaining?: number;
  skillSlug: string;
}

export type ComputedAccess = "subscription" | "owned" | "free" | "preview" | "locked";

/**
 * Check if a skill is naturally free ($0 list price or explicitly free tier).
 */
export function isSkillFree(slug: string): boolean {
  const product = PRODUCTS.find((p) => p.slug === slug);
  if (!product) return false;
  return product.amountCents === 0 || product.blurb.toLowerCase().includes("free preview");
}

/**
 * Evaluates skill access deterministically.
 */
export function canRunSkill(params: SkillAccessParams): ComputedAccess {
  const { tier, purchasedSlugs, runsRemaining = 1, skillSlug } = params;

  // 1. Subscription grants access to everything
  if (tierAtLeast(tier, "all_access")) {
    return "subscription";
  }

  // 2. Explicitly purchased one-time product
  if (purchasedSlugs.includes(skillSlug)) {
    return "owned";
  }

  // 3. Free skills are never locked out
  if (isSkillFree(skillSlug)) {
    return "free";
  }

  // 4. Free preview quota
  if (runsRemaining > 0) {
    return "preview";
  }

  // 5. Otherwise locked
  return "locked";
}
