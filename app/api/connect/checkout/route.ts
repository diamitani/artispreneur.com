import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createDirectChargeCheckoutSession, getStripeClient } from "@/lib/stripe-connect";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Zod schema for direct charge checkout.
 */
const DirectCheckoutSchema = z.object({
  accountId: z.string().startsWith("acct_", "Valid connected account ID required"),
  priceId: z.string().optional(),
  productName: z.string().optional(),
  unitAmountCents: z.number().int().positive().optional(),
  currency: z.string().length(3).default("usd"),
  quantity: z.number().int().positive().default(1),
  // Platform fee percentage or specific amount in cents (defaults to 10% platform application fee)
  applicationFeeAmountCents: z.number().int().nonnegative().optional(),
  customerEmail: z.string().email().optional(),
});

/**
 * POST /api/connect/checkout
 *
 * Initiates a Direct Charge Checkout Session hosted on Stripe.
 *
 * Direct Charge Pattern:
 * - The charge is processed directly on the Connected Account (`stripeAccount: accountId`).
 * - The customer sees the creator/artist as the merchant of record.
 * - The Artispreneur platform collects an `application_fee_amount` on the transaction.
 */
export async function POST(req: NextRequest) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = DirectCheckoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 422 },
      );
    }

    const {
      accountId,
      priceId,
      productName,
      unitAmountCents,
      currency,
      quantity,
      applicationFeeAmountCents,
      customerEmail,
    } = parsed.data;

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        {
          error: "STRIPE_SECRET_KEY is not configured.",
          mockCheckoutUrl: `/connect/storefront/${accountId}/success?session_id=cs_test_mock_${Date.now()}`,
        },
        { status: 503 },
      );
    }

    // Default application fee: 10% of transaction amount or specified fee
    const feeInCents =
      applicationFeeAmountCents !== undefined
        ? applicationFeeAmountCents
        : unitAmountCents
        ? Math.round(unitAmountCents * quantity * 0.1) // 10% platform fee
        : 100; // $1.00 fallback fee

    const origin = req.nextUrl.origin;
    const successUrl = `${origin}/connect/storefront/${accountId}/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${origin}/connect/storefront/${accountId}`;

    const session = await createDirectChargeCheckoutSession({
      accountId,
      priceId,
      productName,
      unitAmountCents,
      currency,
      quantity,
      applicationFeeAmountCents: feeInCents,
      successUrl,
      cancelUrl,
      customerEmail,
    });

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
      accountId,
      applicationFeeCents: feeInCents,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to initiate Direct Charge Checkout";
    console.error("[api/connect/checkout] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
