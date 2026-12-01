import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getCachedDirectoryFacets } from "@/lib/directory";

/**
 * GET /api/directory/facets — filter values + counts for the directory UX.
 * Public (aggregate counts only, no contacts). Cached for an hour.
 */
export const revalidate = 3600;

const loadCachedFacets = unstable_cache(
  async () => getCachedDirectoryFacets(createServiceClient()),
  ["directory-facets-v1"],
  { revalidate: 3600, tags: ["directory-facets"] },
);

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Directory is not configured yet — Supabase env vars are missing." },
      { status: 503 },
    );
  }
  try {
    const facets = await loadCachedFacets();
    return NextResponse.json(facets, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Facets query failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
