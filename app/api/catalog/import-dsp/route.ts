import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { extractDspMetadata } from "@/lib/catana/dsp-extractor";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { evaluateCatanaTrack } from "@/lib/catana/typesafe";

export const runtime = "nodejs";

const ImportSchema = z.object({
  url: z.string().url("Valid HTTPS streaming URL required"),
  status: z.enum(["draft", "unreleased", "released"]).default("released"),
});

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Catalog is not configured yet. Supabase env vars are missing." },
      { status: 503 }
    );
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const rate = await checkEndpointRateLimit(user.id, "catalog-import");
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many imports (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = ImportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid streaming URL (SoundCloud, YouTube, Spotify)." },
      { status: 422 }
    );
  }

  const { url, status } = parsed.data;

  // 1. Extract DSP metadata via oEmbed / OpenGraph
  const diagnostics: string[] = [];
  const dspData = await extractDspMetadata(url, diagnostics);
  if (!dspData) {
    return NextResponse.json(
      {
        error:
          "Could not retrieve metadata from that streaming link. Ensure the track or video is publicly accessible.",
        reason: diagnostics.slice(0, 3),
      },
      { status: 422 }
    );
  }

  // 2. Run TypeSafe AI (Jev System One) evaluation
  const aiEvaluation = await evaluateCatanaTrack({
    title: dspData.title,
    artist: dspData.artist,
    hasAudioFile: false,
    splits: [],
    dspLinks: { [dspData.platform]: dspData.url },
    status,
  });

  const sb = createServiceClient();

  // 3. Persist to catalog_tracks
  const { data: track, error: insertError } = await sb
    .from("catalog_tracks")
    .insert({
      user_id: user.id,
      title: dspData.title,
      status,
      cover_art_url: dspData.coverArtUrl || null,
      primary_genre: aiEvaluation.primaryGenre || "Hip-Hop / Rap",
      dsp_links: { [dspData.platform]: dspData.url },
      completeness_score: aiEvaluation.completenessScorePercent,
      sync_ready: aiEvaluation.isSyncReady,
      copyright_alert: aiEvaluation.hasCopyrightRisk,
      metadata: {
        artist: dspData.artist,
        platform: dspData.platform,
        embed_html: dspData.embedHtml || null,
        description: dspData.description || null,
        cover_art_url: dspData.coverArtUrl || null,
        ai_evaluation: {
          completeness_tier: aiEvaluation.completenessTier,
          sync_suitability: aiEvaluation.syncSuitability,
          pro_opportunity_probability: aiEvaluation.proClaimingOpportunityProbability,
          has_pro_opportunity: aiEvaluation.hasProOpportunity,
          recommendations: aiEvaluation.recommendations,
          is_mock: aiEvaluation.isMock,
        },
      },
    })
    .select(
      "id,user_id,title,isrc,status,duration_seconds,bpm,musical_key,primary_genre,sub_genres,audio_file_url,audio_file_size,audio_format,completeness_score,sync_ready,copyright_alert,metadata,created_at"
    )
    .single();

  if (insertError) {
    console.error("[catana/import-dsp] Insert error:", insertError);
    return NextResponse.json(
      { error: `Failed to save imported track: ${insertError.message}` },
      { status: 502 }
    );
  }

  // 4. Record in catalog_dsp_sync table
  try {
    await sb.from("catalog_dsp_sync").insert({
      track_id: track.id,
      user_id: user.id,
      platform: dspData.platform,
      platform_track_id: dspData.platformTrackId || dspData.url,
      platform_url: dspData.url,
    });
  } catch (dspErr) {
    console.warn("[catana/import-dsp] Non-fatal dsp sync record error:", dspErr);
  }

  return NextResponse.json(
    {
      success: true,
      track,
      dspData,
      aiEvaluation,
    },
    { status: 201 }
  );
}
