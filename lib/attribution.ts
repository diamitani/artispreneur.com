/**
 * WS12 campaign attribution — server entry point.
 *
 * Re-exports the pure core (lib/attribution-core.ts) and adds the one
 * storage helper, persistSignupAttribution, which loads Supabase
 * dynamically and fails graceful. Server callers (auth confirm path,
 * /api/events) import from here; client components must import from
 * lib/attribution-core directly so no server module ever enters the
 * client bundle.
 */

export * from "./attribution-core";
import {
  buildEntryFields,
  type Attribution,
  type EntryFields,
  type StoredAttribution,
} from "./attribution-core";

/* ------------------------------------------------------------------ */
/* Storage: signup write (server only callers; fail graceful)          */
/* ------------------------------------------------------------------ */

async function serviceClient() {
  const { createServiceClient, isSupabaseConfigured } = await import("./supabase/server");
  if (!isSupabaseConfigured()) return null;
  return createServiceClient();
}

export interface PersistAttributionResult {
  stored: boolean;
  reason?: "not_configured" | "no_attribution" | "first_touch_exists" | "storage_absent" | "error";
  entry?: EntryFields;
}

/**
 * Persist the entry attribution onto the user record at signup
 * (called by the auth confirm path on signup_completed). Composes
 * with WS4b: the stored referrer is read, never rewritten, and is
 * returned so the caller can shape the signup_completed event meta.
 *
 * Fail graceful by design: when migration 040 is unapplied the entry
 * columns do not exist, the selects/updates error, and this returns
 * { stored: false, reason: "storage_absent" } while attribution keeps
 * living in agent_events. First touch at the row level too: an
 * existing entry_campaign is never overwritten.
 */
export async function persistSignupAttribution(params: {
  userId: string;
  attribution: Attribution | StoredAttribution | null | undefined;
}): Promise<PersistAttributionResult & { referrerUserId: string | null; referralLinkId: string | null }> {
  const none = { referrerUserId: null as string | null, referralLinkId: null as string | null };
  if (!params.userId || !params.attribution) return { stored: false, reason: "no_attribution", ...none };
  try {
    const sb = await serviceClient();
    if (!sb) return { stored: false, reason: "not_configured", ...none };

    // Read the profile row in widening fallbacks so a pre-040 database
    // (no entry_* columns) still yields the subtype + WS4b referrer.
    let profileRow: Record<string, unknown> | null = null;
    let entryCampaign: string | null = null;
    const full = await sb
      .from("profiles")
      .select("entry_campaign,music_subtypes,referred_by_user_id,referral_code")
      .eq("user_id", params.userId)
      .maybeSingle();
    if (!full.error && full.data) {
      profileRow = full.data as Record<string, unknown>;
      entryCampaign = typeof profileRow.entry_campaign === "string" ? profileRow.entry_campaign : null;
    } else {
      const mid = await sb
        .from("profiles")
        .select("music_subtypes,referred_by_user_id,referral_code")
        .eq("user_id", params.userId)
        .maybeSingle();
      if (!mid.error && mid.data) {
        profileRow = mid.data as Record<string, unknown>;
      } else {
        const base = await sb.from("profiles").select("music_subtypes").eq("user_id", params.userId).maybeSingle();
        if (!base.error && base.data) profileRow = base.data as Record<string, unknown>;
      }
    }

    let referrerUserId = typeof profileRow?.referred_by_user_id === "string" ? profileRow.referred_by_user_id : null;
    let referralLinkId = typeof profileRow?.referral_code === "string" ? profileRow.referral_code : null;
    if (!referrerUserId) {
      try {
        const { getStoredReferrer } = await import("./referral");
        referrerUserId = await getStoredReferrer(params.userId);
      } catch {
        /* WS4b storage absent: referrer stays null */
      }
    }
    if (referrerUserId === params.userId) referrerUserId = null;

    const entry = buildEntryFields(params.attribution, profileRow);
    if (entryCampaign) {
      return { stored: false, reason: "first_touch_exists", entry, referrerUserId, referralLinkId };
    }
    const { error } = await sb.from("profiles").update({ ...entry }).eq("user_id", params.userId);
    if (error) return { stored: false, reason: "storage_absent", entry, referrerUserId, referralLinkId };
    return { stored: true, entry, referrerUserId, referralLinkId };
  } catch {
    return { stored: false, reason: "error", ...none };
  }
}
