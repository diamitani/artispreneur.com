import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStripe } from "@/lib/stripe";
import { priceIdForLookupKey } from "@/lib/stripe-prices";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { trackAndFlush } from "@/lib/analytics/posthog-server";
import { getStorageAddon, storageAddonsEnabled } from "@/lib/storage/plans";
import { STORAGE_ADDON_KIND } from "@/lib/storage/addons-server";

export const runtime = "nodejs";

const Body = z.object({ addonId: z.string().max(40) });

/**
 * POST /api/storage/checkout { addonId } → Stripe Checkout URL for a monthly
 * storage add-on. Synced-price only (same policy as the plan ladder): if the
 * Stripe price with the add-on's lookup key doesn't exist, refuse with 503
 * and never fall back to an inline amount for a recurring charge.
 */
export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to add storage." }, { status: 401 });
  if (!storageAddonsEnabled()) return NextResponse.json({ error: "Extra storage isn't on sale yet." }, { status: 503 });
  const rate = await checkEndpointRateLimit(user.id, "billing-checkout");
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many checkout attempts. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  const addon = parsed.success ? getStorageAddon(parsed.data.addonId) : undefined;
  if (!addon) return NextResponse.json({ error: "Choose a storage add-on." }, { status: 422 });
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Payments not configured yet." }, { status: 503 });
  const price = await priceIdForLookupKey(stripe, addon.lookupKey);
  if (!price) {
    return NextResponse.json({ error: "This storage add-on isn't set up in payments yet. Nothing was charged." }, { status: 503 });
  }

  // Reuse the artist's Stripe customer so the add-on shows in the billing portal.
  let customer: string | null = null;
  if (isSupabaseConfigured()) {
    try {
      const { data } = await createServiceClient().from("profiles").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
      customer = typeof data?.stripe_customer_id === "string" && data.stripe_customer_id ? data.stripe_customer_id : null;
    } catch { customer = null; }
  }

  const metadata = { user_id: user.id, kind: STORAGE_ADDON_KIND, addon_id: addon.id };
  const origin = req.nextUrl.origin;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      metadata,
      subscription_data: { metadata },
      ...(customer ? { customer } : user.email ? { customer_email: user.email } : {}),
      success_url: `${origin}/app/files?storage=success#storage`,
      cancel_url: `${origin}/app/files#storage`,
    });
    await trackAndFlush(user.id, "checkout_started", { product_slug: `storage:${addon.id}`, mode: "subscription", amount_cents: addon.priceCents, currency: "usd" });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[storage/checkout] session creation failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 502 });
  }
}
