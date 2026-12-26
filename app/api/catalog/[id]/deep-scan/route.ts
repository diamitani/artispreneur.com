import { sharedPrivateHoldOn } from "@/lib/ai/private-hold";
import { catalogScopeError } from "@/lib/catana/workspace-safety";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { isOwnedCatalogAudio } from "@/lib/catana/audio-object";
import { CATALOG_AUDIO_BUCKET } from "@/lib/catana/storage";
import { MAX_AUDIO_UPLOAD_BYTES, extensionOf } from "@/lib/catana/upload-flow";
import { decodeToPcm, ffmpegPath, measureLoudness, probeMedia, transcodeForTranscription } from "@/lib/catana/ffmpeg";
import { lyricSheetMarkdown, runDeepScan } from "@/lib/catana/deep-scan";
import { buildDeepScanUpdate, titleSourceOf, type TrackForScan } from "@/lib/catana/apply-deep-scan";
import { resolveTranscriber, transcribeAudio, type Transcriber } from "@/lib/catana/lyrics";
import { suggestSemanticTags } from "@/lib/catana/semantic-tags";
import { getUserKey, type UserKey } from "@/lib/ai/user-key";
import { paidModel, userModel } from "@/lib/ai/provider";
import { renderFile } from "@/lib/files/render";
import { AGENT_FILES_BUCKET, storeAgentFile } from "@/lib/files/store";

export const runtime = "nodejs";
export const maxDuration = 60;

const BodySchema = z.object({
  /** Transcribe the lyrics (speech-to-text). Default true. */
  lyrics: z.boolean().default(true),
  /** AI genre / mood / theme suggestions. Default true. */
  tags: z.boolean().default(true),
  /** Replace a working-filename title with the file's title tag or the sung hook. Default true. */
  applyTitle: z.boolean().default(true),
});

const TRACK_SELECT =
  "id,user_id,title,isrc,status,lyrics,bpm,musical_key,primary_genre,sub_genres,duration_seconds,audio_file_url,audio_file_size,audio_format,completeness_score,sync_ready,copyright_alert,audio_features,metadata,created_at";

const SEMANTIC_MODEL = process.env.CATANA_TAGS_MODEL?.trim() || "openai/gpt-4o-mini";

/**
 * POST /api/catalog/[id]/deep-scan — full extraction for one catalogue track
 * (audio or music video): tempo, key + Camelot, tuning in Hz, low-end Hz,
 * frequency balance, LUFS loudness, video facts, lyric transcription (saved to
 * the track and as a lyric sheet in the artist's Files), a title fix for
 * working-filename titles, and AI genre/mood suggestions. Nothing the artist
 * typed is overwritten; see lib/catana/apply-deep-scan.ts.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Catalog is not configured yet." }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const rate = await checkEndpointRateLimit(user.id, "catalog-deep-scan");
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many scans (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  let raw: unknown = {};
  try {
    const text = await req.text();
    raw = text.trim() ? JSON.parse(text) : {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request." }, { status: 422 });
  const opts = parsed.data;

  const sb = createServiceClient();
  const scopeError = await catalogScopeError(sb, user.id);
  if (scopeError) return NextResponse.json({ error: scopeError.error, code: scopeError.code }, { status: scopeError.status });

  const { data: track, error } = await sb.from("catalog_tracks").select(TRACK_SELECT).eq("id", params.id).eq("user_id", user.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load the track." }, { status: 502 });
  if (!track) return NextResponse.json({ error: "Track not found." }, { status: 404 });

  const metadata = (track.metadata as Record<string, any>) || {};
  const bucket = (metadata.storage_bucket as string) || CATALOG_AUDIO_BUCKET;
  const path = track.audio_file_url as string | null;
  if (!path) return NextResponse.json({ error: "This track has no audio or video file to scan. Upload the file first." }, { status: 409 });
  if (!isOwnedCatalogAudio(user.id, bucket, path)) return NextResponse.json({ error: "Invalid storage location." }, { status: 403 });
  if (Number(track.audio_file_size ?? 0) > MAX_AUDIO_UPLOAD_BYTES) return NextResponse.json({ error: "File is larger than the 150 MB scan limit." }, { status: 413 });

  if (!(await ffmpegPath()) && !/wav/i.test(String(track.audio_format ?? ""))) {
    return NextResponse.json(
      { error: "The audio decoder (ffmpeg) is not available on this server, so only WAV files can be scanned. Set FFMPEG_PATH or install ffmpeg-static." },
      { status: 503 },
    );
  }

  const { data: blob, error: dlErr } = await sb.storage.from(bucket).download(path);
  if (dlErr || !blob) return NextResponse.json({ error: "Could not read the file from storage." }, { status: 502 });
  const bytes = Buffer.from(await blob.arrayBuffer());

  // Speech-to-text and tag model: the artist's own key first. A failed key read
  // is not "no key": we then skip AI steps instead of silently using ours.
  let credential: UserKey | null = null;
  let keyReadFailed = false;
  try {
    credential = await getUserKey(user.id);
  } catch {
    keyReadFailed = true;
  }
  // Uploaded audio and lyrics are private: with the hold on, only the artist's own key may read them.
  const hold = sharedPrivateHoldOn();
  const picked = keyReadFailed ? null : resolveTranscriber(credential);
  const transcriber: Transcriber | null = hold && picked?.billing === "site" ? null : picked;
  const semanticModel = (() => {
    if (keyReadFailed || !opts.tags) return null;
    if (hold && !credential) return null;
    try {
      return credential ? { model: userModel(credential), label: `${credential.provider}/byok` } : { model: paidModel(SEMANTIC_MODEL), label: SEMANTIC_MODEL };
    } catch {
      return null;
    }
  })();

  const dir = await mkdtemp(join(tmpdir(), "catana-"));
  const ext = extensionOf(String(metadata.storage_path ?? path)) || "bin";
  const filePath = join(dir, `${randomUUID()}.${ext.replace(/[^a-z0-9]/gi, "").slice(0, 5) || "bin"}`);
  try {
    await writeFile(filePath, bytes);
    const scan = await runDeepScan({
      filePath,
      fileName: path.split("/").pop() ?? "track",
      head: bytes,
      current: { title: track.title as string, titleSource: titleSourceOf(track as TrackForScan), artist: (metadata.artist as string) ?? null },
      tools: {
        probe: probeMedia,
        decode: (p, o) => decodeToPcm(p, o),
        loudness: measureLoudness,
        transcode: p => transcodeForTranscription(p),
      },
      lyrics: opts.lyrics ? { transcriber, transcribe: (audio, t) => transcribeAudio(audio, t, { fileName: "track.mp3" }) } : null,
      semantic: semanticModel ? input => suggestSemanticTags(input, semanticModel.model, semanticModel.label) : null,
    });
    if (keyReadFailed) scan.warnings.push("Could not read your saved AI key, so lyrics and tag suggestions were skipped. Nothing was sent with our key instead.");
    if (opts.tags && !semanticModel && !keyReadFailed) scan.warnings.push("No AI model is configured for genre and mood suggestions.");

    // Lyric sheet into the artist's Files (the vault), replacing the previous copy.
    let lyricsFile: { file_id: string; download_url: string; file_name: string } | null = null;
    if (scan.lyrics.status === "transcribed" && scan.lyrics.text) {
      try {
        const title = (scan.title.shouldReplace && opts.applyTitle ? scan.title.suggested : track.title) || "Untitled";
        const docTitle = `${title} - Lyrics (draft)`;
        const docBytes = await renderFile("docx", { title: docTitle, markdown: lyricSheetMarkdown({ title, artist: metadata.artist ?? null, result: scan }), footer: "Artispreneur Catana · machine transcription, needs artist review" });
        const stored = await storeAgentFile(sb, { userId: user.id, title: docTitle, format: "docx", bytes: docBytes, source: "create_file" });
        lyricsFile = { file_id: stored.file_id, download_url: stored.download_url, file_name: stored.file_name };
        const previous = metadata.lyrics_file as { file_id?: string } | undefined;
        if (previous?.file_id && previous.file_id !== stored.file_id) {
          const { data: old } = await sb.from("agent_files").select("id,storage_path").eq("user_id", user.id).eq("id", previous.file_id).maybeSingle();
          if (old) {
            await sb.storage.from(AGENT_FILES_BUCKET).remove([old.storage_path as string]).catch(() => {});
            await sb.from("agent_files").delete().eq("user_id", user.id).eq("id", old.id);
          }
        }
      } catch (err) {
        console.warn("[catana/deep-scan] lyric sheet not saved:", err instanceof Error ? err.message : "unknown");
        scan.warnings.push("The lyrics were saved on the track, but the lyric sheet could not be added to your Files.");
      }
    }

    const { updates, applied } = buildDeepScanUpdate(track as TrackForScan, scan, { applyTitle: opts.applyTitle, lyricsFile });
    const { data: updated, error: upErr } = await sb.from("catalog_tracks").update(updates).eq("id", track.id).eq("user_id", user.id).select(TRACK_SELECT).single();
    if (upErr || !updated) return NextResponse.json({ error: "The scan ran but could not be saved. Try again." }, { status: 502 });

    return NextResponse.json({ track: updated, scan, applied, lyricsFile });
  } catch (err) {
    console.error("[catana/deep-scan] failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "The scan failed. Try again." }, { status: 500 });
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
