import { NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { searchDirectory, type DirectorySortKey, type SortDir } from "@/lib/directory";
import { hasDirectoryUnlock } from "@/lib/entitlements";
import { rowsToCsv, DIRECTORY_CSV_COLUMNS } from "@/lib/csv";

/**
 * GET /api/directory/export — CSV export of directory listings.
 *
 * Paid feature (WL-7), enforced server-side:
 *   1. Supabase Auth session (cookie) or Bearer — else 401.
 *   2. All-Access/Label tier OR completed directory-download purchase — else 402 → /pricing.
 *   3. Entitled: CSV of the filtered query, max 5,000 rows, contacts included.
 *
 * Stripe webhook is the entitlement source of truth. Without Stripe secrets
 * the gate still works when profiles.tier is set (QA / ops path).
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
  if (!(await hasDirectoryUnlock(sb, user.id))) {
    return NextResponse.json(
      { error: "CSV export unlocks with All-Access or a $19.99 one-time directory download", upgrade: "/pricing" },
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
