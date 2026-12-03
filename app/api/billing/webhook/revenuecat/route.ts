import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { asTier, tierAtLeast } from "@/lib/tiers";
import { ALL_ACCESS_SLUG } from "@/lib/products";

// Mirrors lib/revenuecat.ts (a browser-only module, so not imported here).
const PRO_ENTITLEMENT_ID = "artispreneur_pro";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACCOUNT_EVENTS = new Set(["INITIAL_PURCHASE", "RENEWAL", "NON_RENEWING_PURCHASE", "PRODUCT_CHANGE", "EXPIRATION", "CANCELLATION"]);

function matchesSecret(header: string | null, secret: string): boolean {
  if (!header?.startsWith("Bearer ")) return false;
  const provided = Buffer.from(header.slice(7));
  const expected = Buffer.from(secret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

/**
 * POST /api/billing/webhook/revenuecat
 *
 * Handles incoming webhooks from RevenueCat for both Web & Mobile purchases.
 * Event types:
 * - INITIAL_PURCHASE: User subscribed or bought lifetime access
 * - RENEWAL: Successful renewal
 * - CANCELLATION: User canceled (keeps access until expiration)
 * - EXPIRATION: Entitlement revoked -> downgrade to free
 * - NON_RENEWING_PURCHASE: Lifetime purchase completed
 *
 * Rules: only the exact 'artispreneur_pro' entitlement counts; the
 * app_user_id must be an account (Supabase user id); a live Stripe
 * subscription owns the tier and is never overwritten; prices are recorded
 * only as reported; a failed write answers 500 so RevenueCat retries.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const expectedSecret = process.env.REVENUECAT_WEBHOOK_SECRET;

  // Never accept a webhook when verification cannot be performed.
  if (!expectedSecret) {
    console.error("[revenuecat/webhook] REVENUECAT_WEBHOOK_SECRET is not configured");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }
  if (!matchesSecret(authHeader, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const event = body?.event;
  if (!event || typeof event !== "object" ||
      typeof event.type !== "string" || !ACCOUNT_EVENTS.has(event.type) ||
      typeof event.app_user_id !== "string" ||
      !event.app_user_id.trim() || event.app_user_id.length > 128 ||
      typeof event.id !== "string" || !UUID_RE.test(event.id) ||
      (event.product_id != null && typeof event.product_id !== "string") ||
      (event.entitlement_ids != null && (!Array.isArray(event.entitlement_ids) ||
        !event.entitlement_ids.every((id: unknown) => typeof id === "string"))) ||
      (event.entitlement_id != null && typeof event.entitlement_id !== "string")) {
    return NextResponse.json({ error: "Invalid event envelope" }, { status: 400 });
  }

  const eventType: string = event.type;
  const productId: string = event.product_id || "";
  const entitlementIds: string[] = event.entitlement_ids || (event.entitlement_id ? [event.entitlement_id] : []);
  // Exact entitlement only. Product-name substrings ("pro", "monthly") used to
  // grant All-Access to any product that happened to contain them.
  if (!entitlementIds.includes(PRO_ENTITLEMENT_ID)) {
    return NextResponse.json({ received: true, ignored: "not_pro_entitlement" });
  }
  // Anonymous RevenueCat ids ($RCAnonymousID:...) cannot be tied to an
  // account; only a Supabase user id can carry an entitlement.
  const userId: string = event.app_user_id;
  if (!UUID_RE.test(userId)) {
    console.error(`[revenuecat/webhook] event ${event.id} has a non-account app_user_id; nothing granted.`);
    return NextResponse.json({ received: true, ignored: "anonymous_app_user" });
  }

  const sb = createServiceClient();
  const { data: profile, error: readError } = await sb
    .from("profiles")
    .select("tier, subscription_status, stripe_subscription_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (readError) return NextResponse.json({ error: "profile_read_failed" }, { status: 500 });
  if (!profile) return NextResponse.json({ received: true, ignored: "unknown_user" });

  const currentTier = asTier(profile.tier);
  // A live Stripe subscription owns the tier; RevenueCat must never
  // downgrade or overwrite it.
  const stripeOwnsTier =
    Boolean(profile.stripe_subscription_id) &&
    (profile.subscription_status === "active" || profile.subscription_status === "trialing");
  const now = new Date().toISOString();

  switch (eventType) {
    case "INITIAL_PURCHASE":
    case "RENEWAL":
    case "NON_RENEWING_PURCHASE":
    case "PRODUCT_CHANGE": {
      const price = event.price_in_purchased_currency;
      // Record the purchase only with the price RevenueCat reported; never
      // invent one.
      if (typeof price === "number" && Number.isFinite(price) && price >= 0) {
        const { error } = await sb.from("purchases").upsert(
          {
            user_id: userId,
            product_slug: productId || ALL_ACCESS_SLUG,
            stripe_session_id: `rc_${event.id}`,
            amount_cents: Math.round(price * 100),
            currency: typeof event.currency === "string" ? event.currency.toLowerCase() : "usd",
            status: "completed",
          },
          { onConflict: "stripe_session_id" },
        );
        if (error) return NextResponse.json({ error: "purchase_write_failed" }, { status: 500 });
      } else {
        console.error(`[revenuecat/webhook] event ${event.id} has no price; purchase row not recorded.`);
      }
      // Raise to All-Access only; never lower a higher tier (Pro, Label).
      if (!tierAtLeast(currentTier, "all_access")) {
        const { error } = await sb
          .from("profiles")
          .update({ tier: "all_access", subscription_status: "active", updated_at: now })
          .eq("user_id", userId);
        if (error) return NextResponse.json({ error: "profile_write_failed" }, { status: 500 });
      }
      break;
    }

    case "EXPIRATION": {
      if (!stripeOwnsTier && currentTier === "all_access") {
        const { error } = await sb
          .from("profiles")
          .update({ tier: "free", subscription_status: "expired", updated_at: now })
          .eq("user_id", userId);
        if (error) return NextResponse.json({ error: "profile_write_failed" }, { status: 500 });
      }
      break;
    }

    case "CANCELLATION": {
      // Access continues until EXPIRATION; only the status changes.
      if (!stripeOwnsTier) {
        const { error } = await sb
          .from("profiles")
          .update({ subscription_status: "canceled", updated_at: now })
          .eq("user_id", userId);
        if (error) return NextResponse.json({ error: "profile_write_failed" }, { status: 500 });
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
