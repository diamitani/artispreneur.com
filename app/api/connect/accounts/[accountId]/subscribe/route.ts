import { requireConnectOwner } from "@/lib/stripe-connect-auth";
import { NextRequest, NextResponse } from "next/server";
import { createCreatorSubscriptionCheckoutSession, getStripeClient } from "@/lib/stripe-connect";
import { getRequestUser } from "@/lib/supabase/server";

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

    const access = await requireConnectOwner(accountId);
    if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        {
          error: "STRIPE_SECRET_KEY is missing. Please set STRIPE_SECRET_KEY in .env.local.",
        },
        { status: 503 },
      );
    }

    const origin = req.nextUrl.origin;
    const successUrl = `${origin}/connect/dashboard?accountId=${accountId}&session_id={CHECKOUT_SESSION_ID}&subscribed=true`;
    const cancelUrl = `${origin}/connect/dashboard?accountId=${accountId}&subscribe_cancelled=true`;

    // Never select an arbitrary price or create a paid plan from a request.
    const targetPriceId = process.env.STRIPE_SUBSCRIPTION_PRICE_ID;
    if (!targetPriceId || !targetPriceId.startsWith("price_") || targetPriceId.startsWith("price_sample_")) {
      return NextResponse.json({ error: "Creator subscription pricing is not configured." }, { status: 503 });
    }

    const user = await getRequestUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const session = await createCreatorSubscriptionCheckoutSession({
      accountId,
      userId: user.id,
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
