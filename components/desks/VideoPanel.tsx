"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DownloadSimple, FilmStrip, SpinnerGap, Terminal, CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { VIDEO_FORMATS, totalSeconds, type VideoSpec } from "@/lib/video/hyperframes";
import VideoPreview from "./VideoPreview";
import { deskFetch, DeskApiError } from "./ui";

interface RenderState {
  id: string;
  status: string;
  video_url?: string | null;
  error?: string | null;
}

export default function VideoPanel({ deskId, itemId, spec }: { deskId: string; itemId: string; spec: VideoSpec }) {
  const [render, setRender] = useState<RenderState | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showCli, setShowCli] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const base = `/api/desks/${deskId}/items/${itemId}`;

  const poll = useCallback(async () => {
    try {
      const d = await deskFetch<{ render: RenderState | null; error?: string }>(`${base}/render`);
      setRender(d.render);
      if (d.render && !["completed", "failed"].includes(d.render.status)) {
        timer.current = setTimeout(poll, 8000);
      }
    } catch {
      /* status is best-effort */
    }
  }, [base]);

  useEffect(() => {
    void poll();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [poll]);

  const start = async () => {
    setBusy(true);
    setErr(null);
    try {
      const d = await deskFetch<{ render: RenderState }>(`${base}/render`, { method: "POST" });
      setRender(d.render);
      timer.current = setTimeout(poll, 6000);
    } catch (e) {
      setErr(e instanceof DeskApiError ? e.message : "Couldn't start the render");
      if (e instanceof DeskApiError && e.status === 503) setShowCli(true);
    } finally {
      setBusy(false);
    }
  };

  const f = VIDEO_FORMATS[spec.format];
  const rendering = render && !["completed", "failed"].includes(render.status);

  return (
    <div className="border-b border-line bg-muted/50 px-5 py-4">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,240px)_1fr] sm:items-start">
        <VideoPreview spec={spec} maxHeight={360} />
        <div className="min-w-0 space-y-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">
              <FilmStrip className="h-3.5 w-3.5" aria-hidden /> HyperFrames video
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              {f.label} · {totalSeconds(spec)}s · {f.width}×{f.height}
            </p>
          </div>

          {render?.status === "completed" && render.video_url ? (
            <a
              href={render.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-ap bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 hover:text-white"
            >
              <CheckCircle className="h-4 w-4" weight="fill" aria-hidden /> Download MP4
            </a>
          ) : (
            <button
              type="button"
              onClick={start}
              disabled={busy || Boolean(rendering)}
              className="inline-flex items-center gap-2 rounded-ap bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-ink/85 disabled:opacity-60"
            >
              {busy || rendering ? (
                <SpinnerGap className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <FilmStrip className="h-4 w-4" aria-hidden />
              )}
              {rendering ? "Rendering in the cloud…" : render?.status === "failed" ? "Try render again" : "Render MP4"}
            </button>
          )}
          {render?.status === "failed" && (
            <p className="flex items-start gap-1.5 text-xs text-red-600">
              <WarningCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              {render.error || "The render failed."}
            </p>
          )}
          {err && <p className="text-xs text-red-600">{err}</p>}

          <div className="flex flex-wrap gap-2">
            <a
              href={`${base}/video`}
              className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-ink/25"
            >
              <DownloadSimple className="h-3.5 w-3.5" aria-hidden /> Project (.zip)
            </a>
            <button
              type="button"
              onClick={() => setShowCli((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-ink/25"
              aria-expanded={showCli}
            >
              <Terminal className="h-3.5 w-3.5" aria-hidden /> Render on my computer
            </button>
          </div>
          {showCli && (
            <div className="rounded-lg bg-ink p-3 font-mono text-[11px] leading-relaxed text-white/90">
              <p className="text-white/50"># needs Node.js 22+ and FFmpeg</p>
              <p>unzip {spec.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48) || "video"}.zip -d my-video</p>
              <p>cd my-video && npm run render</p>
              <p className="mt-1 text-white/50"># edit live: npm run dev · share a link: npm run publish</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
