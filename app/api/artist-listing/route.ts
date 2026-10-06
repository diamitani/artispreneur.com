/**
 * GET /api/artist-listing — the signed-in artist's public page (or null), plus
 *   suggested starter values from their private intake profile.
 * PUT /api/artist-listing — create or update that page. One page per user,
 *   so "Edit profile" always lands on the same /artists/<slug>.
 */
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { getOwnListing, ListingError, saveOwnListing } from "@/lib/artist-listings";
import { cleanListingInput } from "@/lib/artist-listing-shared";
import { asIntakeProfile } from "@/lib/intake";

async function requireUser() {
  if (!isSupabaseConfigured()) {
    return { error: NextResponse.json({ error: "Artist pages aren't connected to the database yet." }, { status: 503 }) };
  }
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  return { user };
}

export async function GET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  try {
    const listing = await getOwnListing(auth.user.id);
    let suggested = null;
    if (!listing) {
      const { data } = await createServiceClient().from("profiles").select("intake").eq("user_id", auth.user.id).maybeSingle();
      const intake = asIntakeProfile(data?.intake);
      if (intake) suggested = { name: intake.artistName, genre: intake.genre, city: intake.city };
    }
    return NextResponse.json({ listing, suggested });
  } catch (error) {
    const status = error instanceof ListingError ? error.status : 502;
    return NextResponse.json({ error: error instanceof ListingError ? error.message : "Could not load your artist page." }, { status });
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Page details are invalid." }, { status: 422 });

  const cleaned = cleanListingInput(body);
  if (!cleaned.ok) return NextResponse.json({ error: cleaned.error }, { status: 422 });

  try {
    const listing = await saveOwnListing(auth.user.id, cleaned.value);
    return NextResponse.json({ ok: true, listing });
  } catch (error) {
    if (error instanceof ListingError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Could not save your artist page." }, { status: 502 });
  }
}
