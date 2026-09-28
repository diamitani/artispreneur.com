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
export function identifyDspPlatform(url: string): DspPlatform {
  const lower = url.toLowerCase();
  if (lower.includes("soundcloud.com")) return "soundcloud";
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "youtube";
  if (lower.includes("spotify.com")) return "spotify";
  if (lower.includes("music.apple.com") || lower.includes("itunes.apple.com")) return "apple_music";
  if (lower.includes("bandcamp.com")) return "bandcamp";
  return "other";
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
    const res = await fetch(oembedUrl, {
      headers: { "User-Agent": "Artispreneur-Bot/1.0" },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = await res.json();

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
    const res = await fetch(oembedUrl, {
      headers: { "User-Agent": "Artispreneur-Bot/1.0" },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = await res.json();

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
    const res = await fetch(oembedUrl, {
      headers: { "User-Agent": "Artispreneur-Bot/1.0" },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = await res.json();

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
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ArtispreneurBot/1.0; +https://artispreneur.com)",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const html = await res.text();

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
