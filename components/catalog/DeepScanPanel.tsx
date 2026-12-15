"use client";

import React, { useEffect, useState } from "react";
import { Waveform, Sparkle, MusicNotes, FileText, DownloadSimple, WarningCircle, CheckCircle, FilmStrip, ArrowClockwise } from "@phosphor-icons/react";
import type { CatalogTrack } from "./types";
import { downloadText, requestDeepScan, storedDeepScan } from "@/lib/catana/client-deep-scan";

interface DeepScanPanelProps {
  track: CatalogTrack;
  onTrackUpdated?: (track: CatalogTrack) => void;
}

function Stat({ label, value, sub, source = "analysis" }: { label: string; value: React.ReactNode; sub?: React.ReactNode; source?: string }) {
  return (
    <div className="rounded-ap border border-line bg-elevated p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">{label}</span>
        <span className="text-[9px] uppercase tracking-wider text-ink-faint">{source}</span>
      </div>
      <div className="mt-1 font-mono text-sm font-semibold text-ink">{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-ink-soft">{sub}</div>}
    </div>
  );
}

const dash = "—";

export default function DeepScanPanel({ track, onTrackUpdated }: DeepScanPanelProps) {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [showAllLyrics, setShowAllLyrics] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [lyricsDraft, setLyricsDraft] = useState(track.lyrics ?? "");
  useEffect(() => setLyricsDraft(track.lyrics ?? ""), [track.id, track.lyrics]);
  const scan = storedDeepScan(track);
  const meta = (track.metadata as Record<string, any>) || {};
  const lyricsFile = meta.lyrics_file as { download_url?: string; file_name?: string } | undefined;
  const hasFile = Boolean(track.audio_file_url);

  const run = async () => {
    setRunning(true);
    setError(null);
    setNotes([]);
    try {
      const res = await requestDeepScan<CatalogTrack>(track.id);
      setNotes(res.applied.notes);
      onTrackUpdated?.(res.track);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Deep scan failed.");
    } finally {
      setRunning(false);
    }
  };

  const patch = async (field: string, body: Record<string, unknown>) => {
    setSaving(field);
    setError(null);
    try {
      const res = await fetch(`/api/catalog/${track.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save.");
      onTrackUpdated?.({ ...data.track, audio_features: data.track.audio_features ?? track.audio_features });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(null);
    }
  };

  const a = scan?.analysis;
  const s = scan?.sound;
  const l = scan?.loudness;
  const lyr = scan?.lyrics;
  const sem = scan?.semantic;
  const safeName = (track.title || "track").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "track";

  return (
    <div className="rounded-ap border border-line bg-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
            <Waveform className="h-4 w-4 text-brand" weight="bold" /> Deep scan: sound, frequency &amp; lyrics
          </h3>
          <p className="mt-0.5 max-w-xl text-xs text-ink-soft">
            Reads the whole file (audio or music video): tempo, key, tuning in Hz, low end, frequency balance, loudness (LUFS), and transcribes the lyrics into your Files.
            Measured values are labelled <em>analysis</em>; AI ideas are labelled <em>suggestion</em>. Nothing you typed is overwritten.
          </p>
          {scan && <p className="mt-1 text-[11px] text-ink-faint">Last scan {new Date(scan.scannedAt).toLocaleString()}</p>}
        </div>
        <button
          type="button"
          onClick={run}
          disabled={running || !hasFile}
          className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-3.5 py-2 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep disabled:opacity-50"
          title={hasFile ? undefined : "Upload the audio or video file first"}
        >
          {scan ? <ArrowClockwise className="h-3.5 w-3.5" /> : <Sparkle className="h-3.5 w-3.5" />}
          {running ? "Scanning… (up to a minute)" : scan ? "Rescan" : "Run deep scan"}
        </button>
      </div>

      {!hasFile && <p className="text-xs text-ink-soft">This track has no audio file yet. Upload it to scan.</p>}
      {error && <p role="alert" className="rounded-ap border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">{error}</p>}
      {notes.length > 0 && (
        <ul className="space-y-1 rounded-ap border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-900">
          {notes.map((n, i) => <li key={i} className="flex gap-1.5"><CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{n}</li>)}
        </ul>
      )}

      {!scan && hasFile && !running && <p className="text-xs text-ink-soft">Not scanned yet.</p>}

      {scan && (
        <>
          {/* Title */}
          {scan.title.suggested && scan.title.suggested !== track.title && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-ap border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
              <span><strong>Title idea:</strong> &ldquo;{scan.title.suggested}&rdquo; ({scan.title.suggestedSource === "container-tag" ? "the file's title tag" : "the sung hook"}). {scan.title.reason}</span>
              <button type="button" disabled={saving === "title"} onClick={() => patch("title", { title: scan.title.suggested })} className="rounded-ap border border-amber-300 bg-white px-2.5 py-1 font-semibold hover:bg-amber-100 disabled:opacity-50">
                {saving === "title" ? "Saving…" : "Use this title"}
              </button>
            </div>
          )}

          {/* Video */}
          {scan.media?.hasVideo && scan.media.video && (
            <div className="flex items-center gap-2 text-xs text-ink-soft">
              <FilmStrip className="h-4 w-4 text-brand" /> Music video: {scan.media.video.width}×{scan.media.video.height}
              {scan.media.video.fps ? ` · ${scan.media.video.fps} fps` : ""}{scan.media.video.codec ? ` · ${scan.media.video.codec}` : ""}
              {scan.media.durationSeconds ? ` · ${Math.floor(scan.media.durationSeconds / 60)}:${String(scan.media.durationSeconds % 60).padStart(2, "0")}` : ""}
            </div>
          )}

          {/* Core numbers */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            <Stat label="Tempo" value={a?.feltBpm ? `${a.feltBpm} BPM` : dash} sub={scan.tempoCandidates.length > 1 ? `Also reads as ${scan.tempoCandidates.filter(t => t !== a?.feltBpm).join(" / ")} BPM` : undefined} />
            <Stat label="Key" value={a?.key && a.mode ? `${a.key} ${a.mode}` : dash} sub={a?.keyConfidence != null ? `${Math.round(a.keyConfidence * 100)}% confidence${scan.camelot ? ` · Camelot ${scan.camelot}` : ""}${a.keyConfidence < 0.6 ? " · too low to save" : ""}` : undefined} />
            <Stat label="Tuning" value={s?.tuningHz ? `A4 = ${s.tuningHz} Hz` : dash} sub={s?.tuningLabel ?? undefined} />
            <Stat label="Low end (808 / bass)" value={s?.lowEndHz ? `${s.lowEndHz} Hz` : dash} sub={s?.lowEndNote ? `≈ ${s.lowEndNote}` : undefined} />
            <Stat label="Dominant frequency" value={s?.dominantHz ? `${s.dominantHz} Hz` : dash} sub={s?.dominantNote ? `≈ ${s.dominantNote}` : undefined} />
            <Stat label="Brightness" value={s?.brightnessHz ? `${s.brightnessHz} Hz` : dash} sub={s?.rolloffHz ? `85% of energy below ${s.rolloffHz} Hz` : undefined} />
            <Stat label="Loudness" value={l?.integratedLufs != null ? `${l.integratedLufs} LUFS` : dash} sub={l ? `Range ${l.loudnessRangeLu ?? dash} LU · true peak ${l.truePeakDbtp ?? dash} dBTP` : undefined} />
            <Stat label="Dynamics / energy" value={s?.energyLabel ? `${s.energyLabel} energy` : dash} sub={s ? `Crest ${s.crestDb ?? dash} dB · range ${s.dynamicRangeDb ?? dash} dB` : undefined} />
          </div>
          {l?.integratedLufs != null && (
            <p className="text-[11px] text-ink-soft">
              Streaming reference: Spotify and YouTube play at about −14 LUFS, Apple Music at −16. {l.integratedLufs > -14 ? "This master is louder, so platforms will turn it down." : "This master is at or below the Spotify level."}
            </p>
          )}

          {/* Bands */}
          {s?.bands?.length ? (
            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">Frequency balance (analysis)</p>
              {s.bands.map(b => (
                <div key={b.id} className="flex items-center gap-2 text-[11px]">
                  <span className="w-36 shrink-0 text-ink-soft">{b.label} <span className="text-ink-faint">{b.lowHz}–{b.highHz >= 1000 ? `${b.highHz / 1000}k` : b.highHz} Hz</span></span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, b.percent)}%` }} /></div>
                  <span className="w-10 text-right font-mono text-ink">{b.percent}%</span>
                </div>
              ))}
            </div>
          ) : null}

          {/* Lyrics */}
          <div className="rounded-ap border border-line bg-elevated p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink"><MusicNotes className="h-4 w-4 text-brand" /> Lyrics</p>
              {lyr?.status === "transcribed" && lyr.text && (
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => downloadText(`${safeName}-lyrics.txt`, lyr.text ?? "")} className="inline-flex items-center gap-1 rounded-ap border border-line bg-card px-2 py-1 text-[11px] font-semibold text-ink hover:border-brand/50"><DownloadSimple className="h-3 w-3" /> .txt</button>
                  {lyr.lrc && <button type="button" onClick={() => downloadText(`${safeName}.lrc`, lyr.lrc ?? "")} className="inline-flex items-center gap-1 rounded-ap border border-line bg-card px-2 py-1 text-[11px] font-semibold text-ink hover:border-brand/50"><DownloadSimple className="h-3 w-3" /> Synced .lrc</button>}
                  {lyricsFile?.download_url && <a href={lyricsFile.download_url} className="inline-flex items-center gap-1 rounded-ap border border-line bg-card px-2 py-1 text-[11px] font-semibold text-ink hover:border-brand/50"><FileText className="h-3 w-3" /> Lyric sheet in Files</a>}
                </div>
              )}
            </div>
            <p className="text-[11px] text-ink-soft">{lyr?.note}</p>
            {lyr?.status === "transcribed" && (
              <>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {lyr.languageName && <span className="rounded-full bg-muted px-2 py-0.5 text-ink">Language: {lyr.languageName}</span>}
                  {lyr.explicit && (
                    <span className={`rounded-full px-2 py-0.5 ${lyr.explicit.explicit ? "bg-red-500/10 text-red-700" : "bg-green-500/10 text-green-700"}`}>
                      {lyr.explicit.explicit ? `Likely explicit: ${lyr.explicit.words.map(w => w.word).join(", ")}` : "No explicit words found"}
                    </span>
                  )}
                  <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-800">Draft: check every line</span>
                </div>
{lyr.text && lyricsDraft.trim() !== lyr.text.trim() && (
                  <button type="button" onClick={() => setLyricsDraft(lyr.text ?? "")} className="text-[11px] font-semibold text-brand">Load the transcription into the editor</button>
                )}
              </>
            )}
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-faint" htmlFor={`lyrics-${track.id}`}>Saved lyrics (yours to edit)</label>
            <textarea
              id={`lyrics-${track.id}`}
              value={lyricsDraft}
              onChange={e => setLyricsDraft(e.target.value)}
              rows={showAllLyrics ? 24 : 10}
              maxLength={10000}
              placeholder={lyr?.status === "transcribed" ? "" : "No lyrics saved yet. Run the deep scan to transcribe them, or paste them here."}
              className="w-full rounded-ap border border-line bg-card p-3 text-xs leading-relaxed text-ink focus:border-brand focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" disabled={saving === "lyrics" || lyricsDraft === (track.lyrics ?? "")} onClick={() => patch("lyrics", { lyrics: lyricsDraft.trim() ? lyricsDraft : null })} className="rounded-ap bg-brand px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-deep disabled:opacity-50">
                {saving === "lyrics" ? "Saving…" : "Save lyrics"}
              </button>
              <button type="button" onClick={() => setShowAllLyrics(v => !v)} className="text-[11px] font-semibold text-brand">{showAllLyrics ? "Smaller editor" : "Bigger editor"}</button>
              {meta.lyrics_review === "needs_artist_review" && <span className="text-[11px] text-amber-800">Saved from the transcription; saving your edits marks them reviewed.</span>}
            </div>
          </div>

          {/* Semantic suggestions */}
          {sem && (
            <div className="rounded-ap border border-line bg-elevated p-4 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink"><Sparkle className="h-4 w-4 text-brand" /> Genre, mood &amp; sync ideas <span className="text-[9px] font-normal uppercase tracking-wider text-ink-faint">AI suggestion</span></p>
              {sem.description && <p className="text-xs text-ink-soft">{sem.description}</p>}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {sem.genre && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2 py-0.5 font-semibold text-brand">
                    {sem.genre}
                    {track.primary_genre !== sem.genre && (
                      <button type="button" disabled={saving === "genre"} onClick={() => patch("genre", { primary_genre: sem.genre })} className="underline disabled:opacity-50">
                        {saving === "genre" ? "saving…" : "use as genre"}
                      </button>
                    )}
                  </span>
                )}
                {sem.subGenres.map(g => <span key={g} className="rounded-full bg-muted px-2 py-0.5 text-ink">{g}</span>)}
                {sem.moods.map(m => <span key={m} className="rounded-full bg-muted px-2 py-0.5 text-ink">#{m}</span>)}
              </div>
              {sem.themes.length > 0 && <p className="text-[11px] text-ink-soft"><strong>Themes:</strong> {sem.themes.join(", ")}</p>}
              {sem.syncUseCases.length > 0 && <p className="text-[11px] text-ink-soft"><strong>Sync ideas:</strong> {sem.syncUseCases.join("; ")}</p>}
              <p className="text-[10px] text-ink-faint">{sem.note}</p>
            </div>
          )}

          {scan.warnings.length > 0 && (
            <ul className="space-y-1 text-[11px] text-amber-900">
              {scan.warnings.map((w, i) => <li key={i} className="flex gap-1.5"><WarningCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{w}</li>)}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
