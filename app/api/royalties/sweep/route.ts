import { NextResponse } from "next/server";
import { guard, NO_STORE } from "@/lib/royalties/http";
import { sweepCatalog } from "@/lib/royalties/sweep";

/**
 * POST: sweep the signed-in artist's catalog against free public sources
 * (MusicBrainz live, no key). Records findings for works whose ISRC is not in
 * the public database. PRO / MLC / SoundExchange stay manual checks; the
 * result links them. Free: no AI key, no paid API.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST() {
  const g = await guard("royalty-sweep");
  if (!g.ok) return g.res;
  const result = await sweepCatalog(g.sb, g.userId);
  return NextResponse.json(result, { status: result.ok ? 200 : 502, headers: NO_STORE });
}
