import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/server";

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

  const userId = event.app_user_id;
  const eventType = event.type;
  const productId = event.product_id || "";
  const entitlementIds: string[] = event.entitlement_ids || (event.entitlement_id ? [event.entitlement_id] : []);
  const isProEntitlement = entitlementIds.includes("artispreneur_pro") || productId.includes("pro") || productId.includes("monthly") || productId.includes("yearly") || productId.includes("lifetime");

  const sb = createServiceClient();

  try {
    switch (eventType) {
      case "INITIAL_PURCHASE":
      case "RENEWAL":
      case "NON_RENEWING_PURCHASE":
      case "PRODUCT_CHANGE": {
        if (isProEntitlement) {
          // Record purchase in purchases table
          await sb.from("purchases").upsert(
            {
              user_id: userId,
              product_slug: productId || "all-access",
              stripe_session_id: `rc_${event.id || Date.now()}`,
              amount_cents: Math.round((event.price_in_purchased_currency || 9.99) * 100),
              currency: (event.currency || "USD").toLowerCase(),
              status: "completed",
            },
            { onConflict: "stripe_session_id" }
          );

          // Update profile to all_access Pro tier
          await sb
            .from("profiles")
            .update({
              tier: "all_access",
              subscription_status: "active",
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", userId);
        }
        break;
      }

      case "EXPIRATION": {
        if (isProEntitlement) {
          await sb
            .from("profiles")
            .update({
              tier: "free",
              subscription_status: "expired",
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", userId);
        }
        break;
      }

      case "CANCELLATION": {
        // Keeps tier active until EXPIRATION event fires, but mark status
        await sb
          .from("profiles")
          .update({
            subscription_status: "canceled",
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", userId);
        break;
      }

      default:
        console.log(`[revenuecat/webhook] unhandled event: ${eventType}`);
    }
  } catch (err) {
    console.error("[revenuecat/webhook] Error processing event:", err);
  }

  return NextResponse.json({ received: true });
}
