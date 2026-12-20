import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { takeToken } from "@/lib/rate-limit";
import { FUNNEL_EVENT_TYPES, sanitizeAttributionMeta } from "@/lib/attribution";

export const dynamic = "force-dynamic";

/**
 * POST /api/events — behaviour events for the proactive agent + the Resend
 * nurture campaigns (migration 032, public.agent_events).
 *
 * Auth optional (anonymous pageview / nudge events carry an anon_id).
 * Strictly shaped: whitelisted types, short strings, small flat meta with
 * no PII-shaped keys or values. Fails open with 202 {stored:false} when the
 * table is not there yet — an analytics hiccup must never break the page.
 *
 * WS12: the whitelist also carries the canonical funnel spine
 * (landing_view, signup_completed, activation_completed, pricing_viewed,
 * checkout_started, paid_subscribed, refund, day30_retained) and every
 * event may carry the attribution property keys from lib/attribution.ts.
 */

const TYPES = new Set([
  "pageview",
  "nudge_shown",
  "nudge_clicked",
  "nudge_dismissed",
  "quiz_started",
  "quiz_completed",
  "signup_started",
  "chat_trial_started",
  "chat_trial_capped",
  "byok_guide_viewed",
  "chat_cap_reached",
  // WS3 retention measurement (lib/activation/events.ts)
  "activation",
  "cap_hit",
  "audit_started",
  "audit_completed",
  "release_set",
  // Skill and plan events (kept for historical analytics)
  "intent_detected",
  "pal_plan_created",
  "skill_executed",
  "skill_confirmed",
  "skill_dismissed",
  // WS12 canonical funnel spine (lib/attribution.ts, Campaign Test
  // Package 1.2). signup_started was already whitelisted above; the
  // Set dedupes it.
  ...FUNNEL_EVENT_TYPES,
]);

/**
 * WS12: meta cleaning is delegated to the shared attribution-aware
 * sanitizer in lib/attribution.ts. It preserves the original rules
 * (PII-shaped keys dropped, email-shaped values dropped, flat scalars
 * only, short strings) and extends them append-only: the attribution
 * property keys (utm_*, landing_page, session_id, artist_subtype,
 * referrer_user_id, referral_link_id, amount_paid_cents,
 * signer_anon_id) are validated and given priority on ALL events, so
 * the funnel attribution set is never lost to the generic key cap, and
 * an unlisted utm_campaign value is dropped instead of stored.
 */
function cleanMeta(raw: unknown): Record<string, string | number | boolean> {
  return sanitizeAttributionMeta(raw);
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const bucket = await takeToken({ key: `events:${ip}`, capacity: 60, refillPerSecond: 1 });
  if (!bucket.allowed) return NextResponse.json({ stored: false }, { status: 429 });

  let body: { type?: unknown; page?: unknown; anonId?: unknown; meta?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const type = typeof body.type === "string" ? body.type : "";
  if (!TYPES.has(type)) return NextResponse.json({ error: "Unknown event type." }, { status: 422 });
  const page = typeof body.page === "string" ? body.page.slice(0, 200) : null;
  const anonId = typeof body.anonId === "string" ? body.anonId.slice(0, 64) : null;

  if (!isSupabaseConfigured()) return NextResponse.json({ stored: false }, { status: 202 });
  try {
    const user = await getRequestUser().catch(() => null);
    const { error } = await createServiceClient().from("agent_events").insert({
      user_id: user?.id ?? null,
      anon_id: anonId,
      type,
      page,
      meta: cleanMeta(body.meta),
    });
    if (error) return NextResponse.json({ stored: false }, { status: 202 });
    return NextResponse.json({ stored: true }, { status: 202 });
  } catch {
    return NextResponse.json({ stored: false }, { status: 202 });
  }
}
