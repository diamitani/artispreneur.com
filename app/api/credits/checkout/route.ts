import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStripe } from "@/lib/stripe";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { trackAndFlush } from "@/lib/analytics/posthog-server";
import { getCreditPack } from "@/lib/credits/pricing";
import { creditsEnabled } from "@/lib/credits/server";

export const runtime = "nodejs";

const Body = z.object({ packId: z.string().max(20) });

/** Stripe price ids created by scripts/stripe/sync-products.ts; inline price_data when unset. */
const PACK_PRICE_ENV: Record<string, string> = {
  "pack-5": "STRIPE_PRICE_CREDITS_500",
  "pack-20": "STRIPE_PRICE_CREDITS_2100",
  "pack-50": "STRIPE_PRICE_CREDITS_5500",
};

/** POST /api/credits/checkout { packId } → Stripe Checkout URL for a one-time credit pack. */
export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to buy credits." }, { status: 401 });
  if (!creditsEnabled()) return NextResponse.json({ error: "Credits aren't on sale yet." }, { status: 503 });
  const rate = await checkEndpointRateLimit(user.id, "billing-checkout");
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many checkout attempts. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  const pack = parsed.success ? getCreditPack(parsed.data.packId) : undefined;
  if (!pack) return NextResponse.json({ error: "Choose a credit pack." }, { status: 422 });
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Payments not configured yet." }, { status: 503 });

  const priceId = process.env[PACK_PRICE_ENV[pack.id]];
  const origin = req.nextUrl.origin;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [priceId
        ? { price: priceId, quantity: 1 }
        : { price_data: { currency: "usd", product_data: { name: `Artispreneur AI credits: ${pack.name}` }, unit_amount: pack.priceCents }, quantity: 1 }],
      metadata: { user_id: user.id, kind: "credit_pack", pack_id: pack.id },
      payment_intent_data: { metadata: { user_id: user.id, kind: "credit_pack", pack_id: pack.id } },
      ...(user.email ? { customer_email: user.email } : {}),
      success_url: `${origin}/app/settings?tab=credits&purchase=success`,
      cancel_url: `${origin}/app/settings?tab=credits`,
    });
    await trackAndFlush(user.id, "checkout_started", { product_slug: `credits:${pack.id}`, mode: "payment", amount_cents: pack.priceCents, currency: "usd" });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[credits/checkout] session creation failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 502 });
  }
}
