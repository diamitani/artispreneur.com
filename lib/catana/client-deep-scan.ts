/**
 * Browser helper for POST /api/catalog/[id]/deep-scan. Safe to import from
 * client components (no server-only imports; types only).
 */
import type { DeepScanResult } from "./deep-scan";
import type { ScanApplied } from "./apply-deep-scan";

export interface DeepScanResponse<TTrack = Record<string, unknown>> {
  track: TTrack;
  scan: DeepScanResult;
  applied: ScanApplied;
  lyricsFile: { file_id: string; download_url: string; file_name: string } | null;
}

export async function requestDeepScan<TTrack = Record<string, unknown>>(
  trackId: string,
  opts: { lyrics?: boolean; tags?: boolean; applyTitle?: boolean } = {},
): Promise<DeepScanResponse<TTrack>> {
  const res = await fetch(`/api/catalog/${encodeURIComponent(trackId)}/deep-scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(opts),
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // fall through to the generic error
  }
  if (!res.ok) {
    const msg = data && typeof data === "object" && "error" in data && typeof (data as { error: unknown }).error === "string" ? (data as { error: string }).error : `Deep scan failed (${res.status}).`;
    throw new Error(msg);
  }
  return data as DeepScanResponse<TTrack>;
}

/** The stored scan on a track row, if any. */
export function storedDeepScan(track: { audio_features?: Record<string, unknown> | null }): DeepScanResult | null {
  const scan = track.audio_features?.deep_scan as DeepScanResult | undefined;
  return scan && typeof scan === "object" && "version" in scan ? scan : null;
}

/** Download text as a file in the browser (lyrics .txt / .lrc). */
export function downloadText(fileName: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
