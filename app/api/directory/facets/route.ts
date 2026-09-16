import { NextResponse } from "next/server";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getDirectoryFacets } from "@/lib/directory";

/**
 * GET /api/directory/facets — filter values + counts for the directory UX.
 * Public (aggregate counts only, no contacts). Cached for an hour.
 */
export const revalidate = 3600;

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Directory is not configured yet — Supabase env vars are missing." },
      { status: 503 },
    );
  }
  try {
    const sb = createServiceClient();
    const facets = await getDirectoryFacets(sb);
    return NextResponse.json(facets);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Facets query failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
