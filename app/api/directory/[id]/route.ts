import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { PUBLIC_TABLE, FULL_TABLE } from "@/lib/directory";

/**
 * GET /api/directory/[id] — single listing detail.
 *
 * TIER RULE (Patrick's call), enforced server-side:
 * - Anonymous: `directory_listings_public` — contacts never leave the server.
 * - Signed-in: `directory_listings` with contact_email / contact_phone visible.
 */
export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Directory is not configured yet — Supabase env vars are missing." },
      { status: 503 },
    );
  }

  const user = await getRequestUser();
  const authed = user !== null;
  const table = authed ? FULL_TABLE : PUBLIC_TABLE;

  try {
    const sb = createServiceClient();
    const { data, error } = await sb
      .from(table)
      .select("*")
      .eq("id", params.id)
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    return NextResponse.json({
      tier_applied: authed ? "authed" : "public",
      listing: data,
    });
  } catch (e) {
    console.error("[api/directory/[id]]", e);
    return NextResponse.json({ error: "Failed to fetch listing" }, { status: 500 });
  }
}
