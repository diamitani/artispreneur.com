/**
 * ffmpeg bridge for Catana: decodes any audio or video file the catalogue
 * accepts (MP3, M4A/AAC, FLAC, OGG/Opus, AIFF, WAV, MP4, MOV, WEBM, MKV) to
 * mono PCM for analysis, measures EBU R128 loudness (integrated LUFS, loudness
 * range, true peak), reads the video stream's facts, and makes a small mono
 * MP3 for lyric transcription.
 *
 * Binary lookup: FFMPEG_PATH env, then the ffmpeg-static package, then
 * `ffmpeg` on PATH. When none exists every function returns null and the
 * caller reports "analysis unavailable"; nothing is guessed in its place.
 */
import "server-only";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import type { DecodedPcm } from "./pcm-analysis";

let cachedPath: string | null | undefined;

function staticBinary(): string | null {
  try {
    const p = require("ffmpeg-static") as string | null;
    return p && existsSync(p) ? p : null;
  } catch {
    return null;
  }
}

/** Run a binary; resolves with stdout bytes, stderr text and the exit code. */
function run(bin: string, args: string[], timeoutMs: number, maxStdoutBytes = 64 * 1024 * 1024): Promise<{ code: number | null; stdout: Buffer; stderr: string }> {
  return new Promise(resolve => {
    let child;
    try {
      child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] });
    } catch {
      resolve({ code: -1, stdout: Buffer.alloc(0), stderr: "spawn failed" });
      return;
    }
    const out: Buffer[] = [];
    let outBytes = 0;
    let err = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.stdout.on("data", (d: Buffer) => {
      outBytes += d.length;
      if (outBytes <= maxStdoutBytes) out.push(d);
      else child.kill("SIGKILL");
    });
    child.stderr.on("data", (d: Buffer) => {
      if (err.length < 200_000) err += d.toString("utf8");
    });
    child.on("error", () => {
      clearTimeout(timer);
      resolve({ code: -1, stdout: Buffer.alloc(0), stderr: err || "spawn error" });
    });
    child.on("close", code => {
      clearTimeout(timer);
      resolve({ code, stdout: Buffer.concat(out), stderr: err });
    });
  });
}

/** Path to a working ffmpeg binary, or null. Cached per process. */
export async function ffmpegPath(): Promise<string | null> {
  if (cachedPath !== undefined) return cachedPath;
  const candidates = [process.env.FFMPEG_PATH, staticBinary(), "ffmpeg"].filter((c): c is string => Boolean(c));
  for (const bin of candidates) {
    const r = await run(bin, ["-hide_banner", "-version"], 5000, 1024 * 1024);
    if (r.code === 0) {
      cachedPath = bin;
      return bin;
    }
  }
  cachedPath = null;
  return null;
}

/** Test hook: forget the cached binary lookup. */
export function resetFfmpegPathCache() {
  cachedPath = undefined;
}

export interface DecodeOptions {
  /** Seconds to skip first (e.g. past a quiet intro). Default 0. */
  startSeconds?: number;
  /** Seconds to decode. Default 90. */
  maxSeconds?: number;
  /** Output sample rate. Default 22050 Hz (plenty for tempo, key and Hz up to 11 kHz). */
  sampleRate?: number;
}

/** Decode the first audio stream of a file to mono float PCM. */
export async function decodeToPcm(filePath: string, opts: DecodeOptions = {}): Promise<DecodedPcm | null> {
  const bin = await ffmpegPath();
  if (!bin) return null;
  const sampleRate = opts.sampleRate ?? 22050;
  const args = ["-hide_banner", "-nostdin", "-v", "error"];
  if (opts.startSeconds && opts.startSeconds > 0) args.push("-ss", String(opts.startSeconds));
  args.push("-t", String(opts.maxSeconds ?? 90), "-i", filePath, "-vn", "-map", "0:a:0?", "-ac", "1", "-ar", String(sampleRate), "-f", "f32le", "pipe:1");
  const r = await run(bin, args, 30_000);
  if (r.code !== 0 || r.stdout.length < 4) return null;
  const count = Math.floor(r.stdout.length / 4);
  const samples = new Float32Array(count);
  for (let i = 0; i < count; i++) samples[i] = r.stdout.readFloatLE(i * 4);
  return { sampleRate, channels: 1, samples };
}

export interface LoudnessResult {
  /** Integrated loudness, LUFS (Spotify normalises to −14, Apple Music to −16). */
  integratedLufs: number | null;
  /** Loudness range, LU. */
  loudnessRangeLu: number | null;
  /** True peak, dBTP. */
  truePeakDbtp: number | null;
  method: string;
}

/** Parse the summary ffmpeg's ebur128 filter prints at the end of a run. */
export function parseEbur128Summary(stderr: string): Omit<LoudnessResult, "method"> {
  const summary = stderr.slice(stderr.lastIndexOf("Summary:"));
  const num = (re: RegExp) => {
    const m = summary.match(re);
    const v = m ? Number(m[1]) : NaN;
    return Number.isFinite(v) ? v : null;
  };
  return {
    integratedLufs: num(/I:\s*(-?[\d.]+)\s*LUFS/),
    loudnessRangeLu: num(/LRA:\s*(-?[\d.]+)\s*LU\b/),
    truePeakDbtp: num(/Peak:\s*(-?[\d.]+)\s*dBFS/),
  };
}

/** EBU R128 loudness of the whole file (ITU-R BS.1770). */
export async function measureLoudness(filePath: string): Promise<LoudnessResult | null> {
  const bin = await ffmpegPath();
  if (!bin) return null;
  const r = await run(bin, ["-hide_banner", "-nostdin", "-i", filePath, "-vn", "-map", "0:a:0?", "-af", "ebur128=peak=true", "-f", "null", "-"], 40_000, 1024 * 1024);
  if (r.code !== 0) return null;
  const parsed = parseEbur128Summary(r.stderr);
  if (parsed.integratedLufs === null) return null;
  return { ...parsed, method: "ffmpeg ebur128 (ITU-R BS.1770-4, EBU R128), whole file" };
}

export interface MediaProbe {
  durationSeconds: number | null;
  hasVideo: boolean;
  video: { codec: string | null; width: number | null; height: number | null; fps: number | null } | null;
  audio: { codec: string | null; sampleRate: number | null; channels: string | null; bitrateKbps: number | null } | null;
  /** Container tags (title, artist, comment, encoder, …), lower-cased keys. */
  tags: Record<string, string>;
}

/** Parse the stream summary `ffmpeg -i file` prints (no ffprobe binary needed). */
export function parseFfmpegInfo(stderr: string): MediaProbe {
  const dur = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  const durationSeconds = dur ? Math.round(Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3])) : null;
  const vLine = stderr.split("\n").find(l => /Stream #\d+:\d+.*: Video:/.test(l) && !/attached pic/.test(l));
  const aLine = stderr.split("\n").find(l => /Stream #\d+:\d+.*: Audio:/.test(l));
  let video: MediaProbe["video"] = null;
  if (vLine) {
    const codec = vLine.match(/Video:\s*([a-z0-9_]+)/i)?.[1] ?? null;
    const size = vLine.match(/,\s*(\d{2,5})x(\d{2,5})[\s,\[]/);
    const fps = vLine.match(/([\d.]+)\s*fps/);
    video = { codec, width: size ? Number(size[1]) : null, height: size ? Number(size[2]) : null, fps: fps ? Number(fps[1]) : null };
  }
  let audio: MediaProbe["audio"] = null;
  if (aLine) {
    const codec = aLine.match(/Audio:\s*([a-z0-9_]+)/i)?.[1] ?? null;
    const sr = aLine.match(/(\d+)\s*Hz/);
    const ch = aLine.match(/Hz,\s*([^,]+),/);
    const br = aLine.match(/(\d+)\s*kb\/s/);
    audio = { codec, sampleRate: sr ? Number(sr[1]) : null, channels: ch ? ch[1].trim() : null, bitrateKbps: br ? Number(br[1]) : null };
  }
  // Global metadata block: "  Metadata:\n    title           : Song".
  const tags: Record<string, string> = {};
  const inputIdx = stderr.indexOf("Input #0");
  if (inputIdx >= 0) {
    const after = stderr.slice(inputIdx);
    const end = after.search(/\n\s*Duration:/);
    const block = end > 0 ? after.slice(0, end) : "";
    for (const line of block.split("\n")) {
      const m = line.match(/^\s{4}([A-Za-z0-9_\-]+)\s*:\s(.*)$/);
      if (m && m[2].trim()) tags[m[1].toLowerCase()] = m[2].trim();
    }
  }
  return { durationSeconds, hasVideo: Boolean(video), video, audio, tags };
}

/** Read duration, streams and container tags of an audio or video file. */
export async function probeMedia(filePath: string): Promise<MediaProbe | null> {
  const bin = await ffmpegPath();
  if (!bin) return null;
  // `ffmpeg -i` with no output exits 1 by design; the info is on stderr.
  const r = await run(bin, ["-hide_banner", "-nostdin", "-i", filePath], 15_000, 1024 * 1024);
  if (!/Input #0/.test(r.stderr)) return null;
  return parseFfmpegInfo(r.stderr);
}

/**
 * Small mono MP3 (16 kHz, 48 kb/s ≈ 0.36 MB a minute) for speech-to-text, so a
 * full song or music video stays far below the 25 MB transcription upload cap.
 */
export async function transcodeForTranscription(filePath: string, maxSeconds = 900): Promise<Buffer | null> {
  const bin = await ffmpegPath();
  if (!bin) return null;
  const r = await run(
    bin,
    ["-hide_banner", "-nostdin", "-v", "error", "-t", String(maxSeconds), "-i", filePath, "-vn", "-map", "0:a:0?", "-ac", "1", "-ar", "16000", "-b:a", "48k", "-f", "mp3", "pipe:1"],
    45_000,
    24 * 1024 * 1024,
  );
  return r.code === 0 && r.stdout.length > 1000 ? r.stdout : null;
}
