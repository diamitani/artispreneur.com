import { NextRequest, NextResponse } from "next/server";
import { getConnectedAccountStatus, getStripeClient } from "@/lib/stripe-connect";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteParams {
  params: {
    accountId: string;
  };
}

/**
 * GET /api/connect/accounts/[accountId]/status
 *
 * Retrieves the live status of a connected account directly from the Stripe V2 API.
 * Per integration rules, this checks:
 * 1. `readyToProcessPayments`: Whether `configuration.merchant.capabilities.card_payments.status === "active"`
 * 2. `requirementsStatus`: `account.requirements.summary.minimum_deadline.status`
 * 3. `onboardingComplete`: `requirementsStatus !== "currently_due" && requirementsStatus !== "past_due"`
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { accountId } = params;

    if (!accountId || !accountId.startsWith("acct_")) {
      return NextResponse.json(
        { error: "Invalid Stripe account ID format. Expected format: acct_..." },
        { status: 400 },
      );
    }

    const stripe = getStripeClient();
    if (!stripe) {
      // Return helpful mock data if no Stripe secret key is present in development
      return NextResponse.json({
        accountId,
        displayName: "Demo Artist (Offline Mock)",
        contactEmail: "artist@artispreneur.com",
        readyToProcessPayments: false,
        onboardingComplete: false,
        requirementsStatus: "currently_due",
        cardPaymentsStatus: "inactive",
        warning: "Stripe API key is not configured. Returning local mock status.",
      });
    }

    // Directly query the Stripe V2 API for live status
    const status = await getConnectedAccountStatus(accountId);

    return NextResponse.json(status);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to retrieve account status from Stripe";
    console.error(`[api/connect/accounts/${params.accountId}/status] Error:`, message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
