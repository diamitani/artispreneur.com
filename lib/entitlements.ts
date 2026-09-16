/**
 * Paid-entitlement checks (server-side only).
 *
 * CSV export is a paid feature. The source of truth is `profiles.is_pro`
 * (see supabase/migrations/002_profiles.sql); Stripe customer/price IDs
 * get attached to the profile later. Fail closed: any error or missing
 * row means NOT entitled.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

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
