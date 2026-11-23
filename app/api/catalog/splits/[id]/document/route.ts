import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextRequest, NextResponse } from "next/server";
import {z} from "zod";
import {publishingSplitInput,masterSplitInput,trackAgreementInput} from "@/lib/catana/split-input";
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
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});
  const { data: track, error } = await sb
    .from("catalog_tracks")
    .select("id, title, isrc, user_id, metadata, created_at")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();

  if (error || !track || track.user_id !== user.id) {
    return NextResponse.json({ error: "Track not found" }, { status: 404 });
  }

  const meta = (track.metadata as Record<string, any>) || {};
  const checked = z.object({
    publishing: z.array(publishingSplitInput).max(100),
    masters: z.array(masterSplitInput).max(100),
    agreements: z.array(trackAgreementInput).max(100),
  }).safeParse({publishing: meta.publishing_splits ?? [], masters: meta.master_splits ?? [], agreements: meta.agreements ?? []});
  if (!checked.success) {
    return NextResponse.json({error: "Some saved splits or agreements need review. Open the track editor and correct them before generating a split sheet."}, {status: 422});
  }
  const pubSplits = checked.data.publishing;
  const masterSplits = checked.data.masters;

  const validation = validateSplits(pubSplits, masterSplits);
  const draft: SplitSheetDraft = {
    id: `spl_${track.id.slice(0, 8)}`,
    track_id: track.id,
    composition_title: track.title,
    recording_title: track.title,
    artist_name: meta.artist || "Unknown",
    isrc: track.isrc,
    upc: meta.upc || null,
    iswc: meta.iswc || null,
    created_at: track.created_at,
    governing_jurisdiction: meta.governing_jurisdiction || "Not supplied",
    publishing_splits: pubSplits,
    master_splits: masterSplits,
    agreements: checked.data.agreements,
    validation,
  };

  const html = generateSplitSheetHtml(draft);
  const isDownload = req.nextUrl.searchParams.get("download") === "1";
  const filename = `${track.title.replace(/[^a-zA-Z0-9_-]/g, "_")}-Split-Sheet.html`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      ...(isDownload
        ? { "Content-Disposition": `attachment; filename="${filename}"` }
        : {}),
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
