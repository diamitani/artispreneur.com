import { requireConnectOwner } from "@/lib/stripe-connect-auth";
import { NextRequest, NextResponse } from "next/server";
import { createConnectedBillingPortalSession, getStripeClient } from "@/lib/stripe-connect";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteParams {
  params: {
    accountId: string;
  };
}

/**
 * POST /api/connect/accounts/[accountId]/portal
 *
 * Creates a Stripe Customer Billing Portal session for the Connected Account.
 * Allows the connected account to view subscription invoices, update payment methods, or cancel.
 *
 * Uses `customer_account: accountId` to link directly to the V2 connected account.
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
          error: "STRIPE_SECRET_KEY is missing. Configure Stripe secret key to open customer billing portal.",
        },
        { status: 503 },
      );
    }

    const origin = req.nextUrl.origin;
    const returnUrl = `${origin}/connect/dashboard?accountId=${accountId}`;

    const portalSession = await createConnectedBillingPortalSession({
      accountId,
      returnUrl,
    });

    return NextResponse.json({
      url: portalSession.url,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create billing portal session";
    console.error(`[api/connect/accounts/${params.accountId}/portal] Error:`, message);
    return NextResponse.json(
      {
        error: message,
        hint: "Ensure the connected account has an active subscription or billing portal is enabled in Stripe Dashboard > Settings > Billing > Customer portal.",
      },
      { status: 500 },
    );
  }
}
