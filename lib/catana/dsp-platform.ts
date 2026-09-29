/**
 * DSP platform identification — pure URL parsing, no server dependencies.
 *
 * Safe to import from both client and server components.
 * Extracted from lib/catana/dsp-extractor.ts to break the server-only
 * dependency chain (safe-remote-fetch.ts → server-only → build error).
 */

export type DspPlatform = "soundcloud" | "youtube" | "spotify" | "apple_music" | "bandcamp" | "other";

const DSP_HOSTS = [
  "soundcloud.com", "youtube.com", "youtu.be", "music.youtube.com",
  "open.spotify.com", "music.apple.com", "itunes.apple.com",
  "bandcamp.com", "audiomack.com",
];

export function allowedDspHost(hostname: string): boolean {
  return DSP_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));
}

/** Reject lookalike hosts and all non-HTTPS DSP URLs before any network fetch. */
export function identifyDspPlatform(raw: string): DspPlatform {
  let hostname: string;
  try {
    const url = new URL(raw);
    hostname = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password || !allowedDspHost(hostname)) return "other";
  } catch { return "other"; }
  if (hostname === "soundcloud.com" || hostname.endsWith(".soundcloud.com")) return "soundcloud";
  if (hostname === "youtu.be" || hostname === "youtube.com" || hostname.endsWith(".youtube.com")) return "youtube";
  if (hostname === "open.spotify.com") return "spotify";
  if (hostname === "music.apple.com" || hostname === "itunes.apple.com") return "apple_music";
  if (hostname === "bandcamp.com" || hostname.endsWith(".bandcamp.com")) return "bandcamp";
  return "other";
}
