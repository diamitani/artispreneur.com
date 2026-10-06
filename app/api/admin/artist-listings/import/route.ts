/**
 * POST /api/admin/artist-listings/import { csv, dryRun? }
 *
 * Operator pastes/uploads a CSV of artists; each becomes an UNCLAIMED public
 * page that the real artist can later claim. Re-running is safe: claimed
 * pages are never overwritten. dryRun=true only validates and counts.
 * Auth: admin role (lib/admin.ts).
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { importListings, ListingError } from "@/lib/artist-listings";
import { parseImportCsv } from "@/lib/artist-listing-shared";

const MAX_ROWS = 2000;

export async function POST(req: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  const body = (await req.json().catch(() => null)) as { csv?: unknown; dryRun?: unknown } | null;
  if (!body || typeof body.csv !== "string" || !body.csv.trim()) {
    return NextResponse.json({ error: "Paste or upload a CSV first." }, { status: 422 });
  }
  const parsed = parseImportCsv(body.csv);
  if (parsed.rows.length === 0) return NextResponse.json({ error: parsed.errors[0] ?? "No artists found.", errors: parsed.errors }, { status: 422 });
  if (parsed.rows.length > MAX_ROWS) {
    return NextResponse.json({ error: `Too many rows (${parsed.rows.length}). Import ${MAX_ROWS} at a time.` }, { status: 422 });
  }
  if (body.dryRun === true) {
    return NextResponse.json({ ok: true, dryRun: true, valid: parsed.rows.length, errors: parsed.errors });
  }

  try {
    const summary = await importListings(parsed.rows);
    return NextResponse.json({ ok: true, ...summary, errors: parsed.errors });
  } catch (error) {
    if (error instanceof ListingError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Import failed." }, { status: 502 });
  }
}
