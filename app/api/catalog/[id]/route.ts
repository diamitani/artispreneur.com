import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {isOwnedCatalogAudio} from "@/lib/catana/audio-object";
import {catalogInputError} from "@/lib/catana/input-error";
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
import { catalogMetadataChecklist } from "@/lib/catana/metadata-checklist";

export const runtime = "nodejs";

const UpdateTrackSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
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
        name: z.string().trim().min(1).max(200),
        role: z.string(),
        publishing: z.number().min(0).max(100),
        master: z.number().min(0).max(100),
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
      { error: "Validation failed", userMessage: catalogInputError(parsed.error), details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const sb = createServiceClient();
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});
  const { data: existing, error: fetchErr } = await sb
    .from("catalog_tracks")
    .select("*")
    .eq("id", params.id)
    .eq("user_id", user.id)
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

  // Saving supplied metadata must not buy an AI call or infer legal clearance.
  const currentMetadata = (existing.metadata as Record<string, any>) || {};
  const publishing = parsed.data.publishing_splits ?? currentMetadata.publishing_splits ?? [];
  const master = parsed.data.master_splits ?? currentMetadata.master_splits ?? [];
  const checklist = catalogMetadataChecklist({
    title: parsed.data.title ?? existing.title,
    artist: parsed.data.artist ?? currentMetadata.artist,
    isrc: parsed.data.isrc !== undefined ? parsed.data.isrc : existing.isrc,
    hasAudio: Boolean(existing.audio_file_url),
    lyrics: parsed.data.lyrics !== undefined ? parsed.data.lyrics : existing.lyrics,
    bpm: parsed.data.bpm !== undefined ? parsed.data.bpm : existing.bpm,
    musicalKey: parsed.data.musical_key !== undefined ? parsed.data.musical_key : existing.musical_key,
    publishing, master,
  });
  updates.completeness_score = checklist.completeness;
  // This endpoint receives declarations, not verified signature/clearance evidence.
  updates.sync_ready = false;
  updates.copyright_alert = null;
  const updatedMetadata: Record<string, unknown> = {
    ...currentMetadata,
    ...(parsed.data.splits !== undefined ? {splits:parsed.data.splits} : {}),
    split_validation: checklist.validation,
    metadata_checklist: {method:checklist.method,recommendations:checklist.recommendations},
    rights: {...currentMetadata.rights,status:"unverified"},
  };
  // Old model judgments must not be presented as a result of this save.
  delete updatedMetadata.ai_evaluation;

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

  // Values the artist typed now outrank anything a deep scan finds later:
  // record them as the artist's, so a rescan never replaces them.
  const artistFields: [unknown, string][] = [
    [parsed.data.title, "title"], [parsed.data.bpm, "bpm"], [parsed.data.musical_key, "musicalKey"],
    [parsed.data.primary_genre, "genre"], [parsed.data.lyrics, "lyrics"],
  ];
  if (artistFields.some(([v]) => v !== undefined)) {
    const extraction = { ...((currentMetadata.extraction as Record<string, any>) ?? {}) };
    const sources = { ...((extraction.sources as Record<string, string>) ?? {}) };
    for (const [v, k] of artistFields) if (v !== undefined) sources[k] = "artist";
    extraction.sources = sources;
    updatedMetadata.extraction = extraction;
    if (parsed.data.lyrics !== undefined) updatedMetadata.lyrics_review = "artist_reviewed";
  }

  updates.metadata = updatedMetadata;

  const { data: updated, error: updateErr } = await sb
    .from("catalog_tracks")
    .update(updates)
    .eq("id", params.id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (updateErr || !updated) {
    return NextResponse.json({ error: updateErr?.message || "Track save was not confirmed." }, { status: 502 });
  }

  return NextResponse.json({ track: updated, metadataChecklist: checklist });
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
  const scopeError = await catalogScopeError(sb,user.id);
  if (scopeError) return NextResponse.json({error:scopeError.error,code:scopeError.code},{status:scopeError.status});
  const { data: track, error: fetchErr } = await sb
    .from("catalog_tracks")
    .select("id, user_id, audio_file_url, audio_file_size, metadata")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();

  if (fetchErr || !track || track.user_id !== user.id) {
    return NextResponse.json({ error: "Track not found." }, { status: 404 });
  }

  // Keep the catalog record if storage removal fails, so the artist can retry.
  if (track.audio_file_url) {
    const bucket = ((track.metadata as Record<string, unknown>)?.storage_bucket as string) || CATALOG_AUDIO_BUCKET;
    if (!isOwnedCatalogAudio(user.id, bucket, track.audio_file_url)) {
      return NextResponse.json({ error: "Audio ownership could not be confirmed. Your catalog record was kept." }, { status: 409 });
    }
    try {
      const { error } = await sb.storage.from(bucket).remove([track.audio_file_url]);
      if (error) return NextResponse.json({ error: "Audio could not be removed. Your catalog record was kept. Please try again." }, { status: 502 });
    } catch {
      return NextResponse.json({ error: "Audio could not be removed. Your catalog record was kept. Please try again." }, { status: 502 });
    }
  }

  // Require the owner-scoped deleted row before reporting success.
  const { data: deleted, error: delErr } = await sb.from("catalog_tracks").delete()
    .eq("id", params.id).eq("user_id", user.id).select("id").single();
  if (delErr || !deleted) {
    return NextResponse.json({ error: "Catalog removal could not be confirmed. Refresh the catalog before trying again." }, { status: 502 });
  }

  // Adjust storage used bytes down
  if (track.audio_file_size) {
    await adjustUserStorageUsed(sb, user.id, -Number(track.audio_file_size));
  }

  return NextResponse.json({ success: true, deletedId: params.id });
}
