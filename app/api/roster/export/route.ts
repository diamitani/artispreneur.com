import { NextResponse } from "next/server";
import { rowsToCsv } from "@/lib/csv";
import { requireRosterUser } from "@/lib/roster/api";
import { ROSTER_CSV_COLUMNS, rosterCsvRows } from "@/lib/roster/model";
import { loadRosterSnapshot } from "@/lib/roster/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The roster to-do list as a spreadsheet. */
export async function GET() {
  const auth = await requireRosterUser();
  if ("error" in auth) return auth.error;
  try {
    const snapshot = await loadRosterSnapshot(auth.sb, auth.user.id);
    if (!snapshot) return NextResponse.json({ error: "You don't have a roster yet." }, { status: 404 });
    return new NextResponse(rowsToCsv(rosterCsvRows(snapshot), [...ROSTER_CSV_COLUMNS]), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="roster-to-do.csv"', "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "The roster can't be loaded right now. Please try again." }, { status: 503 });
  }
}
