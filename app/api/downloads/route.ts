import { NextResponse } from "next/server";
import { getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { DOWNLOADS } from "@/lib/downloads/catalog";
import { isMember, ownedSkus } from "@/lib/downloads/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/downloads: the public catalog, plus what the signed-in user owns. */
export async function GET() {
  const catalog = DOWNLOADS.map(({ sku, kind, name, blurb, priceCents, flagship }) => ({ sku, kind, name, blurb, priceCents, flagship: !!flagship }));
  const user = await getRequestUser().catch(() => null);
  if (!user || !isSupabaseConfigured()) return NextResponse.json({ catalog, signedIn: Boolean(user), owned: [], member: false });
  try {
    const [owned, member] = await Promise.all([ownedSkus(user.id), isMember(user.id).catch(() => false)]);
    return NextResponse.json({ catalog, signedIn: true, owned, member });
  } catch {
    return NextResponse.json({ catalog, signedIn: true, owned: [], member: false, error: "Your purchases are unavailable right now." });
  }
}
