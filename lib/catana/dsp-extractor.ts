/**
 * Catana DSP Link Metadata Extractor
 *
 * Fast, serverless-native extractor for public streaming links:
 * - SoundCloud (oEmbed + OpenGraph)
 * - YouTube / YouTube Music (oEmbed + OpenGraph)
 * - Spotify (oEmbed + OpenGraph)
 * - Generic Music Links (Bandcamp, Apple Music, Audiomack via OpenGraph)
 *
 * Runs without heavy headless browsers (no Playwright needed), executing in
 * <200ms with zero authentication overhead.
 */

import { safeRemoteFetch } from "./safe-remote-fetch";

export type DspPlatform = "soundcloud" | "youtube" | "spotify" | "apple_music" | "bandcamp" | "other";

export interface ExtractedDspMetadata {
  platform: DspPlatform;
  url: string;
  title: string;
  artist: string;
  coverArtUrl?: string;
  durationSeconds?: number;
  platformTrackId?: string;
  embedHtml?: string;
  description?: string;
}

/**
 * Identify platform from streaming URL
 */
const DSP_HOSTS = [
  "soundcloud.com", "youtube.com", "youtu.be", "music.youtube.com",
  "open.spotify.com", "music.apple.com", "itunes.apple.com",
  "bandcamp.com", "audiomack.com",
];

function allowedDspHost(hostname: string): boolean {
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

async function fetchOembed(url: string): Promise<Record<string, string> | null> {
  const response = await safeRemoteFetch(url, {
    headers: { "User-Agent": "Artispreneur-Bot/1.0" },
    maxBytes: 128 * 1024,
    maxRedirects: 0,
    allowedHost: allowedDspHost,
  });
  if (response.status < 200 || response.status >= 300) return null;
  return JSON.parse(response.body.toString("utf8")) as Record<string, string>;
}

/**
 * Clean and parse artist & title from string formatted as "Artist - Title" or "Title by Artist"
 */
function parseArtistAndTitle(rawTitle: string, rawAuthor?: string): { title: string; artist: string } {
  let title = rawTitle.trim();
  let artist = (rawAuthor || "").trim();

  // If author is given and title starts with "Author - ", strip it
  if (artist && title.toLowerCase().startsWith(artist.toLowerCase())) {
    title = title.slice(artist.length).replace(/^[\s–—-]+/, "").trim();
  } else if (!artist && title.includes(" - ")) {
    const parts = title.split(" - ");
    artist = parts[0].trim();
    title = parts.slice(1).join(" - ").trim();
  }

  // Clean common YouTube suffixes like "(Official Video)", "[Music Video]", etc.
  title = title
    .replace(/\s*[([][^\])]*(?:official|video|audio|visualizer|lyrics|hd|4k)[^\])]*[)\]]/gi, "")
    .trim();

  if (!artist) artist = "Independent Artist";
  if (!title) title = rawTitle;

  return { title, artist };
}

/**
 * Extract metadata from SoundCloud using official oEmbed
 */
async function extractSoundCloud(url: string): Promise<ExtractedDspMetadata | null> {
  try {
    const oembedUrl = `https://soundcloud.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    const data = await fetchOembed(oembedUrl);
    if (!data) return null;

    const { title, artist } = parseArtistAndTitle(data.title || "", data.author_name || "");

    return {
      platform: "soundcloud",
      url,
      title,
      artist,
      coverArtUrl: data.thumbnail_url || undefined,
      description: data.description || undefined,
      embedHtml: data.html || undefined,
    };
  } catch (err) {
    console.warn("[dsp-extractor] SoundCloud oEmbed failed:", err);
    return null;
  }
}

/**
 * Extract metadata from YouTube using official oEmbed
 */
async function extractYouTube(url: string): Promise<ExtractedDspMetadata | null> {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    const data = await fetchOembed(oembedUrl);
    if (!data) return null;

    // Extract video ID from URL
    let videoId = "";
    const idMatch = /(?:youtu\.be\/|v=|\/embed\/|\/watch\?v=)([^&#?]+)/.exec(url);
    if (idMatch && idMatch[1]) {
      videoId = idMatch[1];
    }

    const { title, artist } = parseArtistAndTitle(data.title || "", data.author_name || "");
    const coverArtUrl = videoId
      ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
      : data.thumbnail_url || undefined;

    return {
      platform: "youtube",
      url,
      title,
      artist,
      coverArtUrl,
      platformTrackId: videoId,
      embedHtml: data.html || undefined,
    };
  } catch (err) {
    console.warn("[dsp-extractor] YouTube oEmbed failed:", err);
    return null;
  }
}

/**
 * Extract metadata from Spotify using official oEmbed
 */
async function extractSpotify(url: string): Promise<ExtractedDspMetadata | null> {
  try {
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`;
    const data = await fetchOembed(oembedUrl);
    if (!data) return null;

    const { title, artist } = parseArtistAndTitle(data.title || "", "");

    // Extract track ID from URL
    const trackMatch = /track\/([a-zA-Z0-9]+)/.exec(url);
    const platformTrackId = trackMatch ? trackMatch[1] : undefined;

    return {
      platform: "spotify",
      url,
      title,
      artist,
      coverArtUrl: data.thumbnail_url || undefined,
      platformTrackId,
      embedHtml: data.html || undefined,
    };
  } catch (err) {
    console.warn("[dsp-extractor] Spotify oEmbed failed:", err);
    return null;
  }
}

/**
 * Generic OpenGraph fallback for any link
 */
async function extractOpenGraph(url: string, platform: DspPlatform): Promise<ExtractedDspMetadata | null> {
  try {
    const res = await safeRemoteFetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ArtispreneurBot/1.0; +https://artispreneur.com)",
      },
      maxBytes: 512 * 1024,
      maxRedirects: 0,
      allowedHost: allowedDspHost,
    });
    if (res.status < 200 || res.status >= 300) return null;
    const html = res.body.toString("utf8");

    const ogTitleMatch = /<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i.exec(html) ||
      /<meta\s+name=["']title["']\s+content=["']([^"']+)["']/i.exec(html);
    const ogImageMatch = /<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i.exec(html);
    const ogDescMatch = /<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i.exec(html);

    const rawTitle = ogTitleMatch ? ogTitleMatch[1] : "";
    if (!rawTitle) return null;

    const { title, artist } = parseArtistAndTitle(rawTitle);

    return {
      platform,
      url,
      title,
      artist,
      coverArtUrl: ogImageMatch ? ogImageMatch[1] : undefined,
      description: ogDescMatch ? ogDescMatch[1] : undefined,
    };
  } catch (err) {
    console.warn("[dsp-extractor] OpenGraph extract failed:", err);
    return null;
  }
}

/**
 * Primary extractor function
 */
export async function extractDspMetadata(url: string): Promise<ExtractedDspMetadata | null> {
  const platform = identifyDspPlatform(url);
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password ||
      !allowedDspHost(parsed.hostname.toLowerCase())) return null;
  } catch { return null; }

  switch (platform) {
    case "soundcloud": {
      const result = await extractSoundCloud(url);
      if (result) return result;
      return extractOpenGraph(url, "soundcloud");
    }
    case "youtube": {
      const result = await extractYouTube(url);
      if (result) return result;
      return extractOpenGraph(url, "youtube");
    }
    case "spotify": {
      const result = await extractSpotify(url);
      if (result) return result;
      return extractOpenGraph(url, "spotify");
    }
    default:
      return extractOpenGraph(url, platform);
  }
}
