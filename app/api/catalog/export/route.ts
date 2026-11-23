import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextRequest, NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { generateCatalogueCsv } from "@/lib/catana/export-spreadsheet";
import {
  buildMasterCatalogueWorkbook,
  generateMasterCatalogueZip,
} from "@/lib/catana/master-catalogue-exporter";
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
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});
  const { data: tracks, error } = await sb
    .from("catalog_tracks")
    .select(COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 502 });
  }

  const format = req.nextUrl.searchParams.get("format") || "csv";
  const catalogTracks = (tracks || []) as CatalogTrack[];
  const dateTag = new Date().toISOString().slice(0, 10);

  // 1. Full 16-Tab Master Catalogue ZIP Archive
  if (format === "zip" || format === "master_zip" || format === "master") {
    const zipBytes = generateMasterCatalogueZip(catalogTracks);
    const filename = `artispreneur-16tab-master-catalogue-${dateTag}.zip`;

    return new NextResponse(Buffer.from(zipBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  }

  // 2. Full 16-Tab Master Catalogue Structured JSON Workbook
  if (format === "workbook" || format === "master_json") {
    const workbook = buildMasterCatalogueWorkbook(catalogTracks);
    return NextResponse.json(workbook);
  }

  // 3. Raw Tracks JSON
  if (format === "json") {
    return NextResponse.json({
      export_date: new Date().toISOString(),
      user_id: user.id,
      total_tracks: catalogTracks.length,
      tracks: catalogTracks,
    });
  }

  // 4. Default: Standard Flat Catalogue CSV
  const csv = generateCatalogueCsv(catalogTracks);
  const filename = `artispreneur-master-catalogue-${dateTag}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
