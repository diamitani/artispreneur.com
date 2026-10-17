import { NextResponse } from "next/server";
import { getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { DOWNLOADS } from "@/lib/downloads/catalog";
import { ownedSkus } from "@/lib/downloads/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/downloads: the public catalog, plus what the signed-in user owns. */
export async function GET() {
  const catalog = DOWNLOADS.map(({ sku, kind, name, blurb, priceCents, flagship }) => ({ sku, kind, name, blurb, priceCents, flagship: !!flagship }));
  const user = await getRequestUser().catch(() => null);
  if (!user || !isSupabaseConfigured()) return NextResponse.json({ catalog, signedIn: Boolean(user), owned: [] });
  try {
    return NextResponse.json({ catalog, signedIn: true, owned: await ownedSkus(user.id) });
  } catch {
    return NextResponse.json({ catalog, signedIn: true, owned: [], error: "Your purchases are unavailable right now." });
  }
}
