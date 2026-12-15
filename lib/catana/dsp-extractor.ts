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
import { identifyDspPlatform, allowedDspHost, type DspPlatform } from "./dsp-platform";
import { mapItunesSongs } from "./dsp-collection-parse";

// Re-export for backwards compatibility with existing imports
export { identifyDspPlatform, type DspPlatform };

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

/** Short, safe-to-show failure notes (never URLs with tokens, never stack traces). */
function note(diag: string[] | undefined, message: string): void {
  if (diag && diag.length < 6) diag.push(message.slice(0, 120));
}

async function fetchOembed(url: string, diag?: string[]): Promise<Record<string, string> | null> {
  const response = await safeRemoteFetch(url, {
    headers: { "User-Agent": "Artispreneur-Bot/1.0" },
    maxBytes: 128 * 1024,
    maxRedirects: 0,
    allowedHost: allowedDspHost,
  });
  if (response.status < 200 || response.status >= 300) {
    note(diag, `oEmbed ${new URL(url).hostname} returned HTTP ${response.status}`);
    return null;
  }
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

  // A platform/channel label is source metadata, not verified recording artist identity.
  // Missing author stays empty; never invent an artist.
  if (!title) title = rawTitle;

  return { title, artist };
}

/**
 * Extract metadata from SoundCloud using official oEmbed
 */
async function extractSoundCloud(url: string, diag?: string[]): Promise<ExtractedDspMetadata | null> {
  try {
    const oembedUrl = `https://soundcloud.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    const data = await fetchOembed(oembedUrl, diag);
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
    note(diag, `SoundCloud oEmbed failed: ${err instanceof Error ? err.message : "unknown error"}`);
    console.warn("[dsp-extractor] SoundCloud oEmbed failed:", err);
    return null;
  }
}

/**
 * Extract metadata from YouTube using official oEmbed
 */
async function extractYouTube(url: string, diag?: string[]): Promise<ExtractedDspMetadata | null> {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    const data = await fetchOembed(oembedUrl, diag);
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
    note(diag, `YouTube oEmbed failed: ${err instanceof Error ? err.message : "unknown error"}`);
    console.warn("[dsp-extractor] YouTube oEmbed failed:", err);
    return null;
  }
}

/**
 * Extract metadata from Spotify using official oEmbed
 */
async function extractSpotify(url: string, diag?: string[]): Promise<ExtractedDspMetadata | null> {
  try {
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`;
    const data = await fetchOembed(oembedUrl, diag);
    if (!data) return null;

    const { title, artist } = parseArtistAndTitle(data.title || "", "");

    // Extract track ID from URL
    const trackMatch = /track\/([a-zA-Z0-9]+)/.exec(url);
    const platformTrackId = trackMatch ? trackMatch[1] : undefined;

    // Spotify's public page carries the real artist, duration and release date in its meta tags.
    let pageArtist = "";
    let durationSeconds: number | undefined;
    let description: string | undefined;
    if (/\/track\//.test(url)) {
      try {
        const res = await safeRemoteFetch(url, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; facebookexternalhit/1.1; +http://www.facebook.com/externalhit_uatext.php)" },
          maxBytes: 600 * 1024, maxRedirects: 0, allowedHost: allowedDspHost,
        });
        if (res.status < 200 || res.status >= 300) throw new Error("page unavailable");
        const html = res.body.toString("utf8");
        const meta = (n: string) => {
          const m = new RegExp(`<meta[^>]+(?:name|property)=["']${n}["'][^>]+content=["']([^"']*)["']`, "i").exec(html);
          return m ? m[1].replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").trim() : "";
        };
        pageArtist = meta("music:musician_description");
        const dur = Number(meta("music:duration"));
        if (dur > 0 && dur < 7200) durationSeconds = Math.round(dur);
        const rd = meta("music:release_date");
        const og = meta("og:description");
        description = [og, rd ? `Released ${rd}` : ""].filter(Boolean).join(" · ") || undefined;
      } catch { /* oEmbed values still stand */ }
    }

    return {
      platform: "spotify",
      url,
      title,
      artist: artist || pageArtist,
      coverArtUrl: data.thumbnail_url || undefined,
      durationSeconds,
      description,
      platformTrackId,
      embedHtml: data.html || undefined,
    };
  } catch (err) {
    note(diag, `Spotify oEmbed failed: ${err instanceof Error ? err.message : "unknown error"}`);
    console.warn("[dsp-extractor] Spotify oEmbed failed:", err);
    return null;
  }
}

/**
 * Apple Music single song (music.apple.com/cc/song/ID) via Apple's public iTunes Lookup API.
 * The song page itself redirects and is script-rendered, so the API is the reliable source.
 */
async function extractAppleSong(url: string, diag?: string[]): Promise<ExtractedDspMetadata | null> {
  const m = /^https:\/\/music\.apple\.com\/([a-z]{2})\/song\/(?:[^/]+\/)?(\d{3,15})$/.exec(url);
  if (!m) return null;
  try {
    const res = await safeRemoteFetch(`https://itunes.apple.com/lookup?id=${m[2]}&country=${m[1]}`, {
      headers: { Accept: "application/json", "User-Agent": "Artispreneur-Catalog/1.0" },
      maxBytes: 256 * 1024, maxRedirects: 0, allowedHost: (h) => h === "itunes.apple.com",
    });
    if (res.status !== 200) { note(diag, `Apple lookup returned HTTP ${res.status}`); return null; }
    const song = mapItunesSongs(JSON.parse(res.body.toString("utf8")), m[1])[0];
    if (!song) { note(diag, "Apple lookup found no song with that id"); return null; }
    return {
      platform: "apple_music", url, title: song.title, artist: song.artist,
      coverArtUrl: song.coverArtUrl, durationSeconds: song.durationSeconds, platformTrackId: song.platformTrackId,
      description: [song.albumTitle, song.genre, song.releaseDate ? `Released ${song.releaseDate}` : ""].filter(Boolean).join(" · ") || undefined,
    };
  } catch (err) {
    note(diag, `Apple lookup failed: ${err instanceof Error ? err.message : "unknown error"}`);
    return null;
  }
}

/**
 * Generic OpenGraph fallback for any link
 */
async function extractOpenGraph(url: string, platform: DspPlatform, diag?: string[]): Promise<ExtractedDspMetadata | null> {
  try {
    const res = await safeRemoteFetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ArtispreneurBot/1.0; +https://artispreneur.com)",
      },
      maxBytes: 512 * 1024,
      maxRedirects: 0,
      allowedHost: allowedDspHost,
    });
    if (res.status < 200 || res.status >= 300) {
      note(diag, `page ${new URL(url).hostname} returned HTTP ${res.status}`);
      return null;
    }
    const html = res.body.toString("utf8");

    const ogTitleMatch = /<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i.exec(html) ||
      /<meta\s+name=["']title["']\s+content=["']([^"']+)["']/i.exec(html);
    const ogImageMatch = /<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i.exec(html);
    const ogDescMatch = /<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i.exec(html);

    const rawTitle = ogTitleMatch ? ogTitleMatch[1] : "";
    if (!rawTitle) {
      note(diag, "page had no title metadata");
      return null;
    }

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
    note(diag, `page fetch failed: ${err instanceof Error ? err.message : "unknown error"}`);
    console.warn("[dsp-extractor] OpenGraph extract failed:", err);
    return null;
  }
}

/**
 * Primary extractor function
 */
export async function extractDspMetadata(url: string, diag?: string[]): Promise<ExtractedDspMetadata | null> {
  const platform = identifyDspPlatform(url);
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password ||
      !allowedDspHost(parsed.hostname.toLowerCase())) return null;
  } catch { return null; }

  switch (platform) {
    case "soundcloud": {
      const result = await extractSoundCloud(url, diag);
      if (result) return result;
      return extractOpenGraph(url, "soundcloud", diag);
    }
    case "youtube": {
      const result = await extractYouTube(url, diag);
      if (result) return result;
      return extractOpenGraph(url, "youtube", diag);
    }
    case "spotify": {
      const result = await extractSpotify(url, diag);
      if (result) return result;
      return extractOpenGraph(url, "spotify", diag);
    }
    case "apple_music": {
      const result = await extractAppleSong(url, diag);
      if (result) return result;
      return extractOpenGraph(url, "apple_music", diag);
    }
    default:
      return extractOpenGraph(url, platform, diag);
  }
}
