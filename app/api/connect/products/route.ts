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
      return NextResponse.json({ error: "Payments are not available right now." }, { status: 503 });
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
    console.error("[api/connect/products POST] Error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "The product could not be created." }, { status: 500 });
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
      // No demo catalogue: an unconfigured store shows as unavailable.
      return NextResponse.json({ error: "This storefront is not available right now." }, { status: 503 });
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
    console.error("[api/connect/products GET] Error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Products could not be loaded." }, { status: 500 });
  }
}
