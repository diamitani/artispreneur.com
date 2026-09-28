import { NextRequest, NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { generateCatalogueCsv } from "@/lib/catana/export-spreadsheet";
import { CatalogTrack } from "@/components/catalog/types";

export const runtime = "nodejs";

const COLUMNS =
  "id,user_id,title,isrc,status,duration_seconds,bpm,musical_key,primary_genre,sub_genres,audio_file_url,audio_file_size,audio_format,completeness_score,sync_ready,copyright_alert,metadata,created_at";

export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Catalogue is not configured yet. Supabase env vars are missing." },
      { status: 503 }
    );
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const sb = createServiceClient();
  const { data: tracks, error } = await sb
    .from("catalog_tracks")
    .select(COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 502 });
  }

  const format = req.nextUrl.searchParams.get("format") || "csv";

  if (format === "json") {
    return NextResponse.json({
      export_date: new Date().toISOString(),
      user_id: user.id,
      total_tracks: tracks?.length || 0,
      tracks: tracks || [],
    });
  }

  const csv = generateCatalogueCsv((tracks || []) as CatalogTrack[]);
  const filename = `artispreneur-master-catalogue-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
