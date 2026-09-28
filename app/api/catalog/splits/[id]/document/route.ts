import { NextRequest, NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  generateSplitSheetHtml,
  validateSplits,
  SplitSheetDraft,
} from "@/lib/catana/split-sheets";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const sb = createServiceClient();
  const { data: track, error } = await sb
    .from("catalog_tracks")
    .select("id, title, isrc, user_id, metadata, created_at")
    .eq("id", params.id)
    .single();

  if (error || !track || track.user_id !== user.id) {
    return NextResponse.json({ error: "Track not found" }, { status: 404 });
  }

  const meta = (track.metadata as Record<string, any>) || {};
  const pubSplits = meta.publishing_splits || [
    {
      contributor_name: meta.artist || "Independent Artist",
      role: "Songwriter",
      writer_share_percent: 50.0,
      publisher_share_percent: 50.0,
      total_composition_share_percent: 100.0,
      status: "draft",
    },
  ];

  const masterSplits = meta.master_splits || [
    {
      contributor_name: meta.artist || "Independent Artist",
      role: "Primary Artist",
      ownership_percent: 100.0,
      revenue_share_percent: 100.0,
      status: "draft",
    },
  ];

  const validation = validateSplits(pubSplits, masterSplits);
  const draft: SplitSheetDraft = {
    id: `spl_${track.id.slice(0, 8)}`,
    track_id: track.id,
    composition_title: track.title,
    recording_title: track.title,
    artist_name: meta.artist || "Independent Artist",
    isrc: track.isrc,
    upc: meta.upc || null,
    iswc: meta.iswc || null,
    created_at: track.created_at,
    governing_jurisdiction: meta.governing_jurisdiction || "United States (California / New York)",
    publishing_splits: pubSplits,
    master_splits: masterSplits,
    agreements: meta.agreements || [],
    validation,
  };

  const html = generateSplitSheetHtml(draft);
  const isDownload = req.nextUrl.searchParams.get("download") === "1";
  const filename = `${track.title.replace(/[^a-zA-Z0-9_-]/g, "_")}-Split-Sheet.html`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      ...(isDownload
        ? { "Content-Disposition": `attachment; filename="${filename}"` }
        : {}),
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
