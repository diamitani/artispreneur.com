import { requireConnectOwner } from "@/lib/stripe-connect-auth";
import { NextRequest, NextResponse } from "next/server";
import { createAccountOnboardingLink, getStripeClient } from "@/lib/stripe-connect";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteParams {
  params: {
    accountId: string;
  };
}

/**
 * POST /api/connect/accounts/[accountId]/onboard
 *
 * Creates a Stripe Account Onboarding Link using the V2 Account Links API:
 *
 * ```js
 * const accountLink = await stripeClient.v2.core.accountLinks.create({
 *   account: accountId,
 *   use_case: {
 *     type: 'account_onboarding',
 *     account_onboarding: {
 *       configurations: ['merchant', 'customer'],
 *       refresh_url: 'https://example.com/connect/dashboard',
 *       return_url: `https://example.com/connect/dashboard?accountId=${accountId}&onboarded=true`,
 *     },
 *   },
 * });
 * ```
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { accountId } = params;

    if (!accountId || !accountId.startsWith("acct_")) {
      return NextResponse.json(
        { error: "Invalid Stripe account ID. Account ID must begin with 'acct_'." },
        { status: 400 },
      );
    }

    const access = await requireConnectOwner(accountId);
    if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        {
          error: "STRIPE_SECRET_KEY is missing. Add your test secret key to generate a real Stripe onboarding URL.",
        },
        { status: 503 },
      );
    }

    // Determine current site origin for return URLs
    const origin = req.nextUrl.origin;
    const refreshUrl = `${origin}/connect/dashboard?accountId=${accountId}&refresh=true`;
    const returnUrl = `${origin}/connect/dashboard?accountId=${accountId}&onboarded=true`;

    // Create Account Link via V2 API
    const accountLink = await createAccountOnboardingLink({
      accountId,
      refreshUrl,
      returnUrl,
    });

    return NextResponse.json({
      url: accountLink.url,
      account: accountId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create account onboarding link";
    console.error(`[api/connect/accounts/${params.accountId}/onboard] Error:`, message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
