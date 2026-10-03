/**
 * Pure access rule engine for skills.
 * Shared across chat agent, billing, and UI to ensure consistent entitlement checks.
 *
 * Core invariant (HubSpot for Artists Redesign Plan):
 * Free skills ($0) never block and never lock after the first run.
 */

import { PRODUCTS, type Product } from "@/lib/products";
import { tierAtLeast, type Tier } from "@/lib/tiers";

export type SkillAccess = "subscription" | "owned" | "preview" | "locked";

/**
 * One skill's access for one user. Pure (no I/O) so the rule is testable and
 * matches authorizeServiceRun in lib/entitlements.ts exactly:
 *   free marketplace skill → always usable by a signed-in member
 *   subscription → every skill · purchase → that skill · preview left → preview
 * Used by getSkillAccessMap in lib/skills/access.ts (chat + skill downloads).
 */
export function skillAccessFor(input: {
  product: Product | undefined;
  isFree: (p: Product) => boolean;
  subscribed: boolean;
  owned: boolean;
  previewsLeft: number;
  previewsKnown: boolean;
}): SkillAccess {
  if (input.subscribed) return "subscription";
  // Free skills never run out: report them like an owned skill so the agent
  // loads the playbook every time instead of showing a lock after one use.
  if (input.owned || (input.product && input.isFree(input.product))) return "owned";
  if (input.previewsKnown && input.previewsLeft > 0) return "preview";
  return "locked";
}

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

export type SkillAccess = "subscription" | "owned" | "preview" | "locked";

/** One skill's access for one user (pure, no I/O). Used by lib/skills/access.ts. */
export function skillAccessFor(input: {
  product: Product | undefined;
  isFree: (p: Product) => boolean;
  subscribed: boolean;
  owned: boolean;
  previewsLeft: number;
  previewsKnown: boolean;
}): SkillAccess {
  if (input.subscribed) return "subscription";
  if (input.owned || (input.product && input.isFree(input.product))) return "owned";
  if (input.previewsKnown && input.previewsLeft > 0) return "preview";
  return "locked";
}
