/**
 * Paid-entitlement checks (server-side only).
 *
 * CSV export is a paid feature. The source of truth is `profiles.is_pro`
 * (see supabase/migrations/002_profiles.sql); Stripe customer/price IDs
 * get attached to the profile later. Fail closed: any error or missing
 * row means NOT entitled.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_PREVIEW_QUOTA,
  LABEL_PASS_SLUG,
  resolveProductSlug,
} from "./products";

export interface Profile {
  user_id: string;
  email: string | null;
  is_pro: boolean;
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
      .select("user_id,email,is_pro,stripe_customer_id,created_at,updated_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !data) return null;
    return data as Profile;
  } catch {
    return null;
  }
}

/** True when the user may use paid features (CSV export). Fail closed. */
export async function isProUser(
  sb: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const profile = await getProfile(sb, userId);
  return profile?.is_pro === true;
}

/* ------------------------------------------------------------------ */
/* Phase 1 "Real money" — purchase / preview entitlement gate           */
/* ------------------------------------------------------------------ */
/* Backing tables (see migrations; a migration for these must exist     */
/* before the gate grants anything — fail closed otherwise):           */
/* - purchases: one row per completed checkout. Columns: user_id,      */
/*   product_slug, status ('completed' = paid).                        */
/* - service_previews: free-preview quota usage. Columns: user_id,     */
/*   product_slug, used_count.                                         */
/*                                                                     */
/* Fail closed everywhere: any error, missing row, or missing table    */
/* means NOT entitled. Nothing here ever throws.                       */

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

export type ServiceRunReason = "purchase" | "pro" | "preview" | "none";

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
 * - Completed purchase of the product OR of the Label Pass subscription
 *   -> allow, reason "purchase". (Label Pass is all-access; its purchase
 *   record carries product_slug = "label-pass".)
 * - Else pro user (profiles.is_pro) -> allow, reason "pro".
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

    // Purchase of the product itself, or all-access via Label Pass.
    const [ownPurchase, passPurchase] = await Promise.all([
      hasPurchase(sb, userId, productSlug),
      hasPurchase(sb, userId, LABEL_PASS_SLUG),
    ]);
    if (ownPurchase || passPurchase) {
      return {
        allowed: true,
        reason: "purchase",
        previewsLeft: await getPreviewsLeft(sb, userId, productSlug),
      };
    }

    // Pro users get unlimited runs.
    if (await isProUser(sb, userId)) {
      return {
        allowed: true,
        reason: "pro",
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
