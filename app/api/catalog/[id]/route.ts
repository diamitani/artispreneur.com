import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {publishingSplitInput,masterSplitInput,trackAgreementInput} from "@/lib/catana/split-input";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  adjustUserStorageUsed,
  CATALOG_AUDIO_BUCKET,
} from "@/lib/catana/storage";
import { evaluateCatanaTrack } from "@/lib/catana/typesafe";

export const runtime = "nodejs";

const UpdateTrackSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  artist: z.string().max(200).optional(),
  isrc: z.string().max(20).nullable().optional(),
  status: z.enum(["draft", "unreleased", "released"]).optional(),
  bpm: z.number().int().min(30).max(300).nullable().optional(),
  musical_key: z.string().max(20).nullable().optional(),
  primary_genre: z.string().max(50).nullable().optional(),
  lyrics: z.string().max(10000).nullable().optional(),
  features: z.union([z.array(z.string()), z.string()]).optional(),
  producers: z.union([z.array(z.string()), z.string()]).optional(),
  writers: z.union([z.array(z.string()), z.string()]).optional(),
  credits: z.string().max(1000).nullable().optional(),
  release_date: z.string().nullable().optional(),
  upc: z.string().max(30).nullable().optional(),
  frequency: z.number().nullable().optional(),
  style: z.string().max(100).nullable().optional(),
  release_platforms: z.record(z.string(), z.string()).optional(),
  publishing_splits: z.array(publishingSplitInput).max(100).optional(),
  master_splits: z.array(masterSplitInput).max(100).optional(),
  agreements: z.array(trackAgreementInput).max(100).optional(),
  splits: z
    .array(
      z.object({
        name: z.string(),
        role: z.string(),
        publishing: z.number(),
        master: z.number(),
        proAffiliation: z.string().optional(),
        signed: z.boolean().optional(),
      })
    )
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Catalog is not configured yet." }, { status: 503 });
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = UpdateTrackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const sb = createServiceClient();
  const { data: existing, error: fetchErr } = await sb
    .from("catalog_tracks")
    .select("*")
    .eq("id", params.id)
    .single();

  if (fetchErr || !existing || existing.user_id !== user.id) {
    return NextResponse.json({ error: "Track not found." }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updates.title = parsed.data.title;
  if (parsed.data.isrc !== undefined) updates.isrc = parsed.data.isrc;
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.bpm !== undefined) updates.bpm = parsed.data.bpm;
  if (parsed.data.musical_key !== undefined) updates.musical_key = parsed.data.musical_key;
  if (parsed.data.primary_genre !== undefined) updates.primary_genre = parsed.data.primary_genre;
  if (parsed.data.lyrics !== undefined) updates.lyrics = parsed.data.lyrics;

  // Re-run TypeSafe AI evaluation if title, isrc, splits, or musical details change
  const currentTitle = (updates.title as string) || existing.title;
  const currentIsrc = updates.isrc !== undefined ? (updates.isrc as string | null) : existing.isrc;
  const currentStatus = (updates.status as "draft" | "unreleased" | "released") || existing.status;
  const splits = parsed.data.splits || (existing.metadata?.splits as any[]) || [];

  const aiEval = await evaluateCatanaTrack({
    title: currentTitle,
    artist: existing.metadata?.artist || "Independent Artist",
    isrc: currentIsrc,
    hasAudioFile: Boolean(existing.audio_file_url),
    audioFormat: existing.audio_format,
    bpm: updates.bpm !== undefined ? (updates.bpm as number | null) : existing.bpm,
    musicalKey: updates.musical_key !== undefined ? (updates.musical_key as string | null) : existing.musical_key,
    splits,
    genre: (updates.primary_genre as string) || existing.primary_genre || null,
    status: currentStatus,
  });

  updates.completeness_score = aiEval.completenessScorePercent;
  updates.sync_ready = aiEval.isSyncReady;
  updates.copyright_alert = aiEval.hasCopyrightRisk;

  const currentMetadata = (existing.metadata as Record<string, unknown>) || {};
  const updatedMetadata: Record<string, unknown> = {
    ...currentMetadata,
    splits,
    ai_evaluation: {
      completeness_tier: aiEval.completenessTier,
      sync_suitability: aiEval.syncSuitability,
      pro_opportunity_probability: aiEval.proClaimingOpportunityProbability,
      has_pro_opportunity: aiEval.hasProOpportunity,
      recommendations: aiEval.recommendations,
      is_mock: aiEval.isMock,
    },
  };

  if (parsed.data.artist !== undefined) updatedMetadata.artist = parsed.data.artist;
  if (parsed.data.features !== undefined) updatedMetadata.features = parsed.data.features;
  if (parsed.data.producers !== undefined) updatedMetadata.producers = parsed.data.producers;
  if (parsed.data.writers !== undefined) updatedMetadata.writers = parsed.data.writers;
  if (parsed.data.credits !== undefined) updatedMetadata.credits = parsed.data.credits;
  if (parsed.data.release_date !== undefined) updatedMetadata.release_date = parsed.data.release_date;
  if (parsed.data.upc !== undefined) updatedMetadata.upc = parsed.data.upc;
  if (parsed.data.frequency !== undefined) {
    updatedMetadata.frequency = parsed.data.frequency;
    updatedMetadata.sample_rate = parsed.data.frequency;
  }
  if (parsed.data.style !== undefined) updatedMetadata.style = parsed.data.style;
  if (parsed.data.release_platforms !== undefined) {
    updatedMetadata.dsp_links = parsed.data.release_platforms;
    updates.dsp_links = parsed.data.release_platforms;
  }
  if (parsed.data.publishing_splits !== undefined) updatedMetadata.publishing_splits = parsed.data.publishing_splits;
  if (parsed.data.master_splits !== undefined) updatedMetadata.master_splits = parsed.data.master_splits;
  if (parsed.data.agreements !== undefined) updatedMetadata.agreements = parsed.data.agreements;

  updates.metadata = updatedMetadata;

  const { data: updated, error: updateErr } = await sb
    .from("catalog_tracks")
    .update(updates)
    .eq("id", params.id)
    .select()
    .single();

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 502 });
  }

  return NextResponse.json({ track: updated, aiEvaluation: aiEval });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Catalog is not configured yet." }, { status: 503 });
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const sb = createServiceClient();
  const { data: track, error: fetchErr } = await sb
    .from("catalog_tracks")
    .select("id, user_id, audio_file_url, audio_file_size, metadata")
    .eq("id", params.id)
    .single();

  if (fetchErr || !track || track.user_id !== user.id) {
    return NextResponse.json({ error: "Track not found." }, { status: 404 });
  }

  // Delete audio from Supabase Storage if path exists
  if (track.audio_file_url) {
    const bucket = ((track.metadata as Record<string, unknown>)?.storage_bucket as string) || CATALOG_AUDIO_BUCKET;
    try {
      await sb.storage.from(bucket).remove([track.audio_file_url]);
    } catch {
      // Non-fatal
    }
  }

  // Delete from database (cascades assets & splits)
  const { error: delErr } = await sb.from("catalog_tracks").delete().eq("id", params.id);
  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 502 });
  }

  // Adjust storage used bytes down
  if (track.audio_file_size) {
    await adjustUserStorageUsed(sb, user.id, -Number(track.audio_file_size));
  }

  return NextResponse.json({ success: true, deletedId: params.id });
}
