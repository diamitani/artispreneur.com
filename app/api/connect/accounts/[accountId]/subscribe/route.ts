import { NextRequest, NextResponse } from "next/server";
import { createCreatorSubscriptionCheckoutSession, getStripeClient, STRIPE_SUBSCRIPTION_PRICE_ID } from "@/lib/stripe-connect";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteParams {
  params: {
    accountId: string;
  };
}

/**
 * POST /api/connect/accounts/[accountId]/subscribe
 *
 * Creates a Platform Subscription Checkout Session charged directly to the Connected Account.
 * With Stripe Connect V2 accounts, we pass `customer_account: "acct_..."` so the single account ID
 * represents both the merchant seller and the platform subscriber.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { accountId } = params;

    if (!accountId || !accountId.startsWith("acct_")) {
      return NextResponse.json(
        { error: "Invalid Stripe account ID. Must start with 'acct_'." },
        { status: 400 },
      );
    }

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        {
          error: "STRIPE_SECRET_KEY is missing. Please set STRIPE_SECRET_KEY in .env.local.",
        },
        { status: 503 },
      );
    }

    let body: { priceId?: string } = {};
    try {
      body = await req.json();
    } catch {
      // Body is optional; fallback to default price
    }

    const origin = req.nextUrl.origin;
    const successUrl = `${origin}/connect/dashboard?accountId=${accountId}&session_id={CHECKOUT_SESSION_ID}&subscribed=true`;
    const cancelUrl = `${origin}/connect/dashboard?accountId=${accountId}&subscribe_cancelled=true`;

    // Retrieve or create price if in test mode without preconfigured price
    let targetPriceId = body.priceId || process.env.STRIPE_SUBSCRIPTION_PRICE_ID;

    // If no real price ID is configured in env, attempt to look up or create a demo price on platform
    if (!targetPriceId || targetPriceId.startsWith("price_sample_")) {
      try {
        const prices = await stripe.prices.list({ limit: 1, active: true, type: "recurring" });
        if (prices.data.length > 0) {
          targetPriceId = prices.data[0].id;
        } else {
          // Dynamically create an Artispreneur Creator plan price on platform
          const product = await stripe.products.create({
            name: "Artispreneur Creator Pro Plan",
            description: "Full platform access: AI managers, catalogue tracking, and unlimited storefront sales.",
          });
          const newPrice = await stripe.prices.create({
            product: product.id,
            unit_amount: 2900, // $29.00 / mo
            currency: "usd",
            recurring: { interval: "month" },
          });
          targetPriceId = newPrice.id;
        }
      } catch (priceErr) {
        console.warn("[api/connect/subscribe] Could not auto-create subscription price:", priceErr);
        targetPriceId = "price_placeholder";
      }
    }

    const session = await createCreatorSubscriptionCheckoutSession({
      accountId,
      priceId: targetPriceId,
      successUrl,
      cancelUrl,
    });

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
      customerAccount: accountId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create subscription checkout session";
    console.error(`[api/connect/accounts/${params.accountId}/subscribe] Error:`, message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
