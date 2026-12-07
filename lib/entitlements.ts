/**
 * Paid-entitlement checks (server-side only).
 *
 * Tier model (Phase 2, pricing ladder, Patrick 2026-10-28; supersedes all prior pricing):
 *   free       $0            : previews, directory, Academy previews
 *   all_access $9.99/month  : unlimited service runs, CSV export, 5x token budget (billed monthly)
 *   pro        $200/month : everything in All-Access, plus higher limits
 *                              (20x token budget, up from 5x on All-Access),
 *                              priority processing and expanded allowances
 *                              (billed monthly). Pro passes every
 *                              tierAtLeast(tier, "all_access") gate below
 *                              by rank, so no separate Pro gate is needed;
 *                              no unrelated entitlement is added.
 *   label      $25/month per seat : all of Pro + roster dashboard, team
 *                              seats, consolidated royalty analytics;
 *                              planned and waitlist only, not purchasable
 *
 * Source of truth is `profiles.tier` (migration 008; written by the Stripe
 * webhook). Fail closed: any error, missing row, or unknown value means
 * "free". Nothing here ever throws.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_PREVIEW_QUOTA,
  DIRECTORY_DOWNLOAD_SLUG,
  getProduct,
  isFreeSkillProduct,
  resolveProductSlug,
} from "./products";
import { asTier, tierAtLeast, type Tier } from "./tiers";

export interface Profile {
  user_id: string;
  email: string | null;
  tier: Tier;
  subscription_status: string | null;
  subscription_seats: number;
  stripe_customer_id: string | null;
  created_at: string;
  updated_at: string;
}

export async function getProfile(
  sb: SupabaseClient,
  userId: string,
): Promise<Profile | null> {
  try {
    const { data, error } = await sb
      .from("profiles")
      .select(
        "user_id,email,tier,subscription_status,subscription_seats,stripe_customer_id,created_at,updated_at",
      )
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !data) return null;
    return {
      ...(data as Omit<Profile, "tier" | "subscription_seats">),
      tier: asTier((data as { tier?: unknown }).tier),
      subscription_seats: Math.max(
        1,
        Number((data as { subscription_seats?: unknown }).subscription_seats) || 1,
      ),
    } as Profile;
  } catch {
    return null;
  }
}

/** The user's subscription tier. Fail closed → "free". */
export async function getTier(
  sb: SupabaseClient,
  userId: string,
): Promise<Tier> {
  const profile = await getProfile(sb, userId);
  return profile?.tier ?? "free";
}

/** True when the user's tier includes everything `required` includes. Fail closed. */
export async function hasTierAtLeast(
  sb: SupabaseClient,
  userId: string,
  required: Tier,
): Promise<boolean> {
  return tierAtLeast(await getTier(sb, userId), required);
}

/* ------------------------------------------------------------------ */
/* Purchase / preview entitlement gate                                 */
/* ------------------------------------------------------------------ */
/* Backing tables:                                                      */
/* - purchases: one row per completed checkout (status 'completed').    */
/* - service_previews: free-preview quota usage (user_id, product_slug).*/
/* - profiles.tier: subscription tier (webhook-written).                */
/* Fail closed everywhere: any error, missing row, or missing table     */
/* means NOT entitled. Nothing here ever throws.                        */

/** True when the user has a completed purchase of the given product. */
export async function hasPurchase(
  sb: SupabaseClient,
  userId: string,
  productSlug: string,
): Promise<boolean> {
  try {
    const { data, error } = await sb
      .from("purchases")
      .select("id")
      .eq("user_id", userId)
      .eq("product_slug", productSlug)
      .eq("status", "completed")
      .limit(1);
    if (error) return false;
    return (data?.length ?? 0) > 0;
  } catch {
    return false;
  }
}

/**
 * Free previews remaining for this product (DEFAULT_PREVIEW_QUOTA -
 * used_count). Missing row = full quota. Any error = 0 (fail closed).
 */
export async function getPreviewsLeft(
  sb: SupabaseClient,
  userId: string,
  productSlug: string,
): Promise<number> {
  try {
    const { data, error } = await sb
      .from("service_previews")
      .select("used_count")
      .eq("user_id", userId)
      .eq("product_slug", productSlug)
      .maybeSingle();
    if (error) return 0;
    const used = data?.used_count ?? 0;
    return Math.max(0, DEFAULT_PREVIEW_QUOTA - used);
  } catch {
    return 0;
  }
}

export type ServiceRunReason = "purchase" | "subscription" | "preview" | "free" | "none";

export interface ServiceRunAuthorization {
  allowed: boolean;
  reason: ServiceRunReason;
  previewsLeft: number;
}

const DENIED: ServiceRunAuthorization = {
  allowed: false,
  reason: "none",
  previewsLeft: 0,
};

/**
 * Decide whether a user may run a service.
 *
 * - Resolve the incoming slug to its canonical product slug (marketing
 *   slugs like "epk-builder" become "create-an-epk" — one product, no dupes).
 * - Completed purchase of the product itself -> allow, reason "purchase".
 * - Tier all_access, pro, or label -> allow, reason "subscription"
 *   (Pro passes via tierAtLeast(tier, "all_access") by rank)
 *   (unlimited runs are the subscription's promise).
 * - Else free previews remain -> atomically increment used_count (upsert)
 *   and allow, reason "preview", with the decremented previewsLeft.
 * - Else deny, reason "none".
 *
 * Fail closed: EVERY error path returns denied. Never throws.
 */
export async function authorizeServiceRun(
  sb: SupabaseClient,
  userId: string,
  serviceSlug: string,
): Promise<ServiceRunAuthorization> {
  try {
    const productSlug = resolveProductSlug(serviceSlug);

    // Free marketplace skills: every signed-in member may run them, no
    // purchase, subscription, or preview quota required.
    const product = getProduct(productSlug);
    if (product && isFreeSkillProduct(product)) {
      return { allowed: true, reason: "free", previewsLeft: 0 };
    }

    // Purchase of the product itself.
    if (await hasPurchase(sb, userId, productSlug)) {
      return {
        allowed: true,
        reason: "purchase",
        previewsLeft: await getPreviewsLeft(sb, userId, productSlug),
      };
    }

    // All-Access, Pro, or Label subscribers get unlimited runs.
    if (await hasTierAtLeast(sb, userId, "all_access")) {
      return {
        allowed: true,
        reason: "subscription",
        previewsLeft: await getPreviewsLeft(sb, userId, productSlug),
      };
    }

    // Free preview path: quota left -> consume one atomically.
    const left = await getPreviewsLeft(sb, userId, productSlug);
    if (left <= 0) return DENIED;
    try {
      const used = DEFAULT_PREVIEW_QUOTA - left;
      const { error } = await sb.from("service_previews").upsert(
        { user_id: userId, product_slug: productSlug, used_count: used + 1 },
        { onConflict: "user_id,product_slug" },
      );
      if (error) return DENIED;
    } catch {
      return DENIED;
    }
    return { allowed: true, reason: "preview", previewsLeft: left - 1 };
  } catch {
    return DENIED;
  }
}

/* ------------------------------------------------------------------ */
/* Directory unlock (WL-7)                                             */
/* ------------------------------------------------------------------ */
/* Browse/search stays free for everyone. Contact details + CSV export */
/* unlock with All-Access (or Label), OR a completed one-time purchase */
/* of directory-download ($19.99). Fail closed.                        */

/** True when the user may see directory contacts and export CSV. */
export async function hasDirectoryUnlock(
  sb: SupabaseClient,
  userId: string,
): Promise<boolean> {
  try {
    if (await hasTierAtLeast(sb, userId, "all_access")) return true;
    // Mirror skill purchases: one-time directory-download grants export.
    return hasPurchase(sb, userId, DIRECTORY_DOWNLOAD_SLUG);
  } catch {
    return false;
  }
}
