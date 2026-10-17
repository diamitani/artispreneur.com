import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStripe } from "@/lib/stripe";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { trackAndFlush } from "@/lib/analytics/posthog-server";
import { getDownload } from "@/lib/downloads/catalog";
import { canDownload } from "@/lib/downloads/server";
import { oneTimeLineItem } from "@/lib/stripe-prices";

export const runtime = "nodejs";

const Body = z.object({ sku: z.string().min(3).max(120) });

/**
 * POST /api/downloads/checkout { sku } → Stripe Checkout URL. A free account
 * is required, so the purchase, receipt email and re-downloads all attach to it.
 */
export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  const item = parsed.success ? getDownload(parsed.data.sku) : undefined;
  if (!item) return NextResponse.json({ error: "Unknown download." }, { status: 404 });
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({
      error: "Create a free account to buy downloads, so you can download again any time.",
      signup: `/signup?next=${encodeURIComponent("/marketplace?tab=downloads")}`,
    }, { status: 401 });
  }
  const rate = await checkEndpointRateLimit(user.id, "billing-checkout");
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many checkout attempts. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  }
  if (await canDownload(user.id, item).catch(() => false)) {
    return NextResponse.json({ owned: true, download: `/api/downloads/${encodeURIComponent(item.sku)}` });
  }
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Payments not configured yet." }, { status: 503 });
  const origin = req.nextUrl.origin;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [await oneTimeLineItem(stripe, item.lookupKey, `Artispreneur download: ${item.name}`, item.priceCents)],
      metadata: { user_id: user.id, kind: "download", sku: item.sku },
      payment_intent_data: { metadata: { user_id: user.id, kind: "download", sku: item.sku } },
      ...(user.email ? { customer_email: user.email } : {}),
      success_url: `${origin}/marketplace?tab=downloads&purchased=${encodeURIComponent(item.sku)}`,
      cancel_url: `${origin}/marketplace?tab=downloads`,
    });
    await trackAndFlush(user.id, "checkout_started", { product_slug: `download:${item.sku}`, mode: "payment", amount_cents: item.priceCents, currency: "usd" });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[downloads/checkout] session creation failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 502 });
  }
}
