import {directoryIdentitySafe} from "@/lib/directory-identity";
import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { PUBLIC_TABLE, FULL_TABLE } from "@/lib/directory";

/**
 * GET /api/directory/[id] — single listing detail.
 *
 * WL-7 access:
 * - Anonymous: public view (no contacts).
 * - Any signed-in user: full row with contact_email / contact_phone.
 */
export async function GET(
  _req: Request,
  { params }: { params: { id: string } },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Directory is not configured yet — Supabase env vars are missing." },
      { status: 503 },
    );
  }

  const user = await getRequestUser();
  const sb = createServiceClient();
  const table = user ? FULL_TABLE : PUBLIC_TABLE;
  const tier_applied = user ? "signed-in" : "public";

  try {
    const { data, error } = await sb
      .from(table)
      .select("*")
      .eq("id", params.id)
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    return NextResponse.json({
      tier_applied,
      listing: directoryIdentitySafe(data),
    });
  } catch (e) {
    console.error("[api/directory/[id]]", e);
    return NextResponse.json({ error: "Failed to fetch listing" }, { status: 500 });
  }
}
