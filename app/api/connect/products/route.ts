import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createConnectedProduct, listConnectedProducts, getStripeClient } from "@/lib/stripe-connect";
import { requireConnectOwner } from "@/lib/stripe-connect-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Zod validation schema for creating a product on a connected account.
 */
const CreateProductSchema = z.object({
  accountId: z.string().startsWith("acct_", "Valid connected account ID required (starts with acct_)"),
  name: z.string().min(1, "Product name is required").max(120),
  description: z.string().max(500).optional(),
  unitAmountCents: z.number().int().positive("Price must be a positive integer in cents"),
  currency: z.string().length(3).default("usd"),
  images: z.array(z.string().url()).optional(),
});

/**
 * POST /api/connect/products
 *
 * Creates a Stripe Product & Price directly on the Connected Account.
 * Uses the `Stripe-Account: {{accountId}}` header (passed via `{ stripeAccount: accountId }` in Node SDK).
 */
export async function POST(req: NextRequest) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = CreateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 422 },
      );
    }

    const { accountId, name, description, unitAmountCents, currency, images } = parsed.data;

    // Only the creator who owns this connected account may add products to it.
    const access = await requireConnectOwner(accountId);
    if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        {
          error: "STRIPE_SECRET_KEY is not configured.",
          mockProduct: {
            id: "prod_demo_" + Date.now(),
            name,
            description,
            unitAmountCents,
            currency,
            accountId,
          },
        },
        { status: 503 },
      );
    }

    // Create the product on the connected account
    const product = await createConnectedProduct({
      accountId,
      name,
      description,
      unitAmountCents,
      currency,
      images,
    });

    return NextResponse.json({
      success: true,
      product: {
        id: product.id,
        name: product.name,
        description: product.description,
        default_price: product.default_price,
        active: product.active,
        images: product.images,
        created: product.created,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create product on connected account";
    console.error("[api/connect/products POST] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * GET /api/connect/products?accountId=acct_...
 *
 * Lists all active products associated with a specific connected account.
 * Retrieves products directly from the connected account via the `stripeAccount` option.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const accountId = searchParams.get("accountId");

    if (!accountId || !accountId.startsWith("acct_")) {
      return NextResponse.json(
        { error: "Query parameter 'accountId' is required and must start with 'acct_'." },
        { status: 400 },
      );
    }

    const stripe = getStripeClient();
    if (!stripe) {
      // Mock demo products for local development when offline
      return NextResponse.json({
        products: [
          {
            id: "prod_demo_epk",
            name: "Artispreneur EPK Master Press Kit",
            description: "Complete electronic press kit for festival submissions, radio pitching, and DSP curators.",
            default_price: {
              id: "price_demo_epk",
              unit_amount: 4900,
              currency: "usd",
            },
            images: [],
            active: true,
          },
          {
            id: "prod_demo_beat",
            name: "Exclusive Master Track Licensing",
            description: "Full non-exclusive sync rights and high-res WAV stems for commercial synchronization.",
            default_price: {
              id: "price_demo_beat",
              unit_amount: 15000,
              currency: "usd",
            },
            images: [],
            active: true,
          },
        ],
        isMock: true,
      });
    }

    const productList = await listConnectedProducts({
      accountId,
      limit: 20,
    });

    return NextResponse.json({
      products: productList.data,
      has_more: productList.has_more,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list products from connected account";
    console.error("[api/connect/products GET] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
