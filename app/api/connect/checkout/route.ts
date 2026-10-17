import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createDirectChargeCheckoutSession, getStripeClient } from "@/lib/stripe-connect";
import { directChargeFeeCents } from "@/lib/connect-authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Zod schema for direct charge checkout.
 *
 * The buyer only picks what to buy. Price, product name and the platform fee
 * all come from the creator's Stripe price, so a buyer can't set their own
 * amount or zero out the platform fee. Unknown fields are stripped.
 */
const DirectCheckoutSchema = z.object({
  accountId: z.string().startsWith("acct_", "Valid connected account ID required"),
  priceId: z.string().startsWith("price_", "Valid price ID required").optional(),
  quantity: z.number().int().positive().max(10).default(1),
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

    const { accountId, priceId, quantity, customerEmail } = parsed.data;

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

    if (!priceId) {
      return NextResponse.json({ error: "Choose a product to buy." }, { status: 422 });
    }

    // Read the real price from the creator's account; the fee is derived from it.
    let price;
    try {
      price = await stripe.prices.retrieve(priceId, {}, { stripeAccount: accountId });
    } catch {
      return NextResponse.json({ error: "That product is not available." }, { status: 404 });
    }
    if (!price.active || price.type !== "one_time" || price.unit_amount == null) {
      return NextResponse.json({ error: "That product is not available." }, { status: 404 });
    }
    const feeInCents = directChargeFeeCents(price.unit_amount, quantity);

    const origin = req.nextUrl.origin;
    const successUrl = `${origin}/connect/storefront/${accountId}/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${origin}/connect/storefront/${accountId}`;

    const session = await createDirectChargeCheckoutSession({
      accountId,
      priceId,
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
