import { NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { searchDirectory, type DirectorySortKey, type SortDir } from "@/lib/directory";
import { rowsToCsv, DIRECTORY_CSV_COLUMNS } from "@/lib/csv";

/**
 * GET /api/directory/export — CSV export of directory listings.
 *
 * Signed-in feature, enforced server-side: auth session required or 401.
 * CSV of the filtered query, max 5,000 rows, contacts included.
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
  const params = new URL(req.url).searchParams;
  try {
    // searchDirectory deliberately caps pages at 100 for interactive browsing.
    // Walk those pages for a CSV rather than silently exporting only page one.
    const results: Record<string, unknown>[] = [];
    let total = 0;
    const PAGE_SIZE = 100;
    for (let offset = 0; offset < MAX_EXPORT_ROWS; offset += PAGE_SIZE) {
      const page = await searchDirectory(
        sb,
        {
          q: params.get("q") ?? undefined,
          category: params.get("category") ?? undefined,
          state: params.get("state") ?? undefined,
          genre: params.get("genre") ?? undefined,
          sort: (params.get("sort") as DirectorySortKey | null) ?? "name",
          dir: (params.get("dir") as SortDir | null) ?? undefined,
          limit: PAGE_SIZE,
          offset,
        },
        { authed: true },
      );
      total = page.total;
      results.push(...(page.results as Record<string, unknown>[]));
      if (results.length >= total || page.results.length < PAGE_SIZE) break;
    }

    const csv = rowsToCsv(
      results,
      DIRECTORY_CSV_COLUMNS as unknown as string[],
    );
    const stamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="artispreneur-directory-${stamp}.csv"`,
        "x-export-rows": String(results.length),
        "x-export-total": String(total),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Export failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
