import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { searchDirectory, type DirectorySortKey, type SortDir } from "@/lib/directory";

/**
 * GET /api/directory — the industry Rolodex as a data platform.
 *
 * Query params: q, category, state, genre, verified (true/false),
 * verification_status, sort (name|category|city|created_at|region),
 * dir (asc|desc), limit (max 100), offset.
 *
 * ACCESS (WL-7):
 * - Everyone: browse/search via `directory_listings_public` (no contacts).
 * - Every signed-in user: contacts from `directory_listings` and CSV export.
 *
 * Response: { tier_applied: "public" | "signed-in", total, limit, offset, results }
 */
export async function GET(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Directory is not configured yet — Supabase env vars are missing." },
      { status: 503 },
    );
  }

  const params = new URL(req.url).searchParams;
  const verifiedParam = params.get("verified");

  const user = await getRequestUser();
  const sb = createServiceClient();
  const tier_applied = user ? "signed-in" : "public";

  try {
    const page = await searchDirectory(
      sb,
      {
        q: params.get("q") ?? undefined,
        category: params.get("category") ?? undefined,
        state: params.get("state") ?? undefined,
        genre: params.get("genre") ?? undefined,
        verified:
          verifiedParam === "true" ? true : verifiedParam === "false" ? false : undefined,
        verification_status:
          (params.get("verification_status") as
            | "valid"
            | "invalid"
            | "unchecked"
            | "bounced"
            | null) ?? undefined,
        sort: (params.get("sort") as DirectorySortKey | null) ?? undefined,
        dir: (params.get("dir") as SortDir | null) ?? undefined,
        limit: params.get("limit") ? parseInt(params.get("limit") as string, 10) : undefined,
        offset: params.get("offset") ? parseInt(params.get("offset") as string, 10) : 0,
      },
      { authed: Boolean(user) },
    );

    return NextResponse.json(
      {
        tier_applied,
        total: page.total,
        limit: Math.min(Math.max(page.results.length, 0), 100),
        offset: Math.max(parseInt(params.get("offset") ?? "0", 10) || 0, 0),
        results: page.results,
      },
      {
        // Public browse results are identical for every anonymous visitor:
        // let the CDN absorb repeat searches instead of re-running the query
        // (the /directory page measured 7.25s cold). Signed-in responses
        // carry contact data and stay private/uncached.
        headers:
          tier_applied === "public"
            ? { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" }
            : { "Cache-Control": "private, no-store" },
      },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Directory query failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
