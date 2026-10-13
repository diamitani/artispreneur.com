import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createConnectedAccount, getStripeClient } from "@/lib/stripe-connect";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Zod schema for creating a V2 Connected Account.
 */
const CreateAccountSchema = z.object({
  displayName: z.string().min(2, "Display name must be at least 2 characters").max(100),
  contactEmail: z.string().email("Valid contact email is required"),
  country: z.string().length(2).default("us"),
});

/**
 * POST /api/connect/accounts
 *
 * Creates a new Stripe Connected Account using the Stripe V2 Accounts API.
 * Maps the newly created `stripe_account_id` (e.g. acct_123...) to the authenticated user in the database.
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate before any provider effect.
    const user = await getRequestUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const userId = user.id;

    // 2. Parse and validate JSON request body
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = CreateAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 422 },
      );
    }

    const { displayName, contactEmail, country } = parsed.data;

    // 3. Ensure Stripe secret key is present
    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        {
          error: "Stripe is not configured. Please add STRIPE_SECRET_KEY to your environment variables.",
        },
        { status: 503 },
      );
    }

    // 4. Create Connected Account via V2 API
    // Note: Never pass 'type: standard|express|custom' at the top level for V2 accounts
    const account = await createConnectedAccount({
      displayName,
      contactEmail,
      country,
    });

    // 5. Store the mapping from user to account ID in Supabase if configured
    try {
      const sb = createServiceClient();
      const { error: mappingError } = await sb.from("connect_accounts").upsert(
        {
          user_id: userId,
          stripe_account_id: account.id,
          display_name: displayName,
          contact_email: contactEmail,
          country,
          subscription_status: "inactive",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "stripe_account_id" },
      );
      if (mappingError) throw mappingError;
    } catch (dbErr) {
      // A created provider account without an owner mapping is not a working setup.
      console.error("[api/connect/accounts] Owner mapping could not be saved.");
      return NextResponse.json({ error: "Account created but ownership could not be saved. Contact support before retrying.", accountId: account.id }, { status: 503 });
    }

    return NextResponse.json({
      success: true,
      account: {
        id: account.id,
        displayName: account.display_name,
        contactEmail: account.contact_email,
        dashboard: account.dashboard,
        created: account.created,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error creating connected account";
    console.error("[api/connect/accounts] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * GET /api/connect/accounts
 *
 * Retrieves the current user's registered Stripe Connect accounts from the database.
 */
export async function GET() {
  try {
    const user = await getRequestUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const userId = user.id;

    const sb = createServiceClient();
    const { data: accounts, error } = await sb
      .from("connect_accounts")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: "Connected accounts could not be loaded." }, { status: 503 });
    }

    return NextResponse.json({ accounts: accounts || [] });
  } catch (err) {
    return NextResponse.json({ error: "Connected accounts could not be loaded." }, { status: 503 });
  }
}
