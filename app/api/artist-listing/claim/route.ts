/**
 * POST /api/artist-listing/claim { slug, message }
 *
 * Signed-in user asks to claim an unclaimed artist page. Matching email =
 * instant claim; anything else waits for the operator in /admin/artists.
 */
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { ListingError, submitClaim } from "@/lib/artist-listings";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Artist pages aren't connected to the database yet." }, { status: 503 });
  }
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to claim this page." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { slug?: unknown; message?: unknown } | null;
  if (!body || typeof body.slug !== "string") return NextResponse.json({ error: "Missing artist page." }, { status: 422 });

  try {
    const result = await submitClaim(user, body.slug, typeof body.message === "string" ? body.message : "");
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof ListingError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Could not send your claim request." }, { status: 502 });
  }
}
