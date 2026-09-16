import { NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { searchDirectory, type DirectorySortKey, type SortDir } from "@/lib/directory";
import { isProUser } from "@/lib/entitlements";
import { rowsToCsv, DIRECTORY_CSV_COLUMNS } from "@/lib/csv";

/**
 * GET /api/directory/export — CSV export of directory listings.
 *
 * Paid feature, enforced server-side (Patrick's access model):
 *   1. Request must carry a Supabase Auth session (cookie) or Bearer token —
 *      otherwise 401.
 *   2. `profiles.is_pro` must be true for the user — otherwise 402 with an
 *      upgrade path (Stripe customer/price wiring comes later; is_pro is
 *      the entitlement source of truth for v1).
 *   3. Entitled: stream a CSV of the same filtered query as /api/directory,
 *      capped at 5,000 rows per export, contacts included.
 */
const MAX_EXPORT_ROWS = 5000;

export async function GET(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Export is not configured yet — Supabase env vars are missing." },
      { status: 503 },
    );
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to export the directory.", signin: "/login" },
      { status: 401 },
    );
  }

  const sb = createServiceClient();
  if (!(await isProUser(sb, user.id))) {
    return NextResponse.json(
      { error: "CSV export is a paid feature", upgrade: "/pricing" },
      { status: 402 },
    );
  }

  const params = new URL(req.url).searchParams;
  try {
    const page = await searchDirectory(
      sb,
      {
        q: params.get("q") ?? undefined,
        category: params.get("category") ?? undefined,
        state: params.get("state") ?? undefined,
        genre: params.get("genre") ?? undefined,
        sort: (params.get("sort") as DirectorySortKey | null) ?? undefined,
        dir: (params.get("dir") as SortDir | null) ?? undefined,
        limit: MAX_EXPORT_ROWS,
        offset: 0,
      },
      { authed: true },
    );

    const csv = rowsToCsv(
      page.results as Record<string, unknown>[],
      DIRECTORY_CSV_COLUMNS as unknown as string[],
    );
    const stamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="artispreneur-directory-${stamp}.csv"`,
        "x-export-rows": String(page.results.length),
        "x-export-total": String(page.total),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Export failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
