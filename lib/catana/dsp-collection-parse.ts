/**
 * Whole-release / whole-profile link import — pure parsing (no network).
 *
 * An artist can paste an album, single/EP, playlist or artist-profile link and
 * get every track listed for review. This file only understands URLs and the
 * JSON the platforms send back; `dsp-collection.ts` does the fetching.
 *
 * Supported:
 *   Spotify     album, artist, playlist   (Web API when keys are set, else the public embed page)
 *   Apple Music album, artist             (Apple's public iTunes Lookup API)
 */

export type CollectionPlatform = "spotify" | "apple_music";
export type CollectionKind = "album" | "artist" | "playlist";

export interface CollectionRef {
  platform: CollectionPlatform;
  kind: CollectionKind;
  id: string;
  /** Apple storefront, e.g. "us". */
  country?: string;
  url: string;
}

/** One track found inside an album / profile. Every field comes from the platform, never guessed. */
export interface CollectionTrack {
  platform: CollectionPlatform;
  url: string;
  platformTrackId: string;
  title: string;
  artist: string;
  durationSeconds?: number;
  isrc?: string;
  explicit?: boolean;
  albumTitle?: string;
  albumId?: string;
  upc?: string;
  label?: string;
  releaseDate?: string;
  trackNumber?: number;
  discNumber?: number;
  genre?: string;
  coverArtUrl?: string;
}

export interface CollectionResult {
  ref: CollectionRef;
  title: string;
  artist: string;
  coverArtUrl?: string;
  /** Where the list came from — shown to the artist. */
  via: "spotify-api" | "spotify-embed" | "itunes-lookup";
  /** False when the platform only gave part of the catalogue (e.g. Spotify top tracks without API keys). */
  complete: boolean;
  notes: string[];
  tracks: CollectionTrack[];
}

export const MAX_COLLECTION_TRACKS = 300;
export const MAX_COLLECTION_RELEASES = 40;

const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;

/** Recognise an album / artist / playlist link. Returns null for single tracks and everything else. */
export function parseCollectionUrl(raw: string): CollectionRef | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return null;
  const host = u.hostname.toLowerCase();
  const parts = u.pathname.split("/").filter(Boolean);

  if (host === "open.spotify.com") {
    const p = parts[0]?.startsWith("intl-") ? parts.slice(1) : parts;
    const kind = p[0];
    const id = p[1];
    if ((kind === "album" || kind === "artist" || kind === "playlist") && id && SPOTIFY_ID.test(id)) {
      return { platform: "spotify", kind, id, url: `https://open.spotify.com/${kind}/${id}` };
    }
    return null;
  }

  if (host === "music.apple.com" || host === "itunes.apple.com") {
    // /us/album/name/123  · /us/artist/name/123 · /album/123 · /us/album/123?i=456 (that one is a song)
    const country = /^[a-z]{2}$/i.test(parts[0] ?? "") ? parts[0].toLowerCase() : "us";
    const rest = /^[a-z]{2}$/i.test(parts[0] ?? "") ? parts.slice(1) : parts;
    const kind = rest[0];
    const id = rest[rest.length - 1]?.replace(/^id/, "");
    if (u.searchParams.get("i")) return null; // a single song inside an album
    if ((kind === "album" || kind === "artist") && id && /^\d{3,15}$/.test(id)) {
      return { platform: "apple_music", kind, id, country, url: `https://music.apple.com/${country}/${kind}/${id}` };
    }
    return null;
  }
  return null;
}

/** A human label for a ref, used in messages. */
export function describeCollection(ref: CollectionRef): string {
  const platform = ref.platform === "spotify" ? "Spotify" : "Apple Music";
  return `${platform} ${ref.kind === "artist" ? "artist profile" : ref.kind}`;
}

const clean = (s: unknown, max = 500): string =>
  typeof s === "string" ? s.replace(/ /g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";

const positiveSeconds = (ms: unknown): number | undefined => {
  const n = Number(ms);
  return Number.isFinite(n) && n > 0 && n < 4 * 3600 * 1000 ? Math.round(n / 1000) : undefined;
};

const isrcOf = (v: unknown): string | undefined => {
  const s = clean(v, 20).replace(/-/g, "").toUpperCase();
  return /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(s) ? s : undefined;
};

const dateOf = (v: unknown): string | undefined => {
  const s = clean(v, 40);
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(s);
  if (!m) return undefined;
  return [m[1], m[2], m[3]].filter(Boolean).join("-");
};

/** Largest picture from a Spotify-style image list. */
function biggestImage(images: unknown): string | undefined {
  if (!Array.isArray(images)) return undefined;
  let best: { url: string; size: number } | undefined;
  for (const img of images) {
    const url = typeof img?.url === "string" && img.url.startsWith("https://") ? img.url : "";
    const size = Number(img?.width ?? img?.maxWidth ?? 0) || 0;
    if (url && (!best || size > best.size)) best = { url, size };
  }
  return best?.url;
}

// ── Spotify public embed page ────────────────────────────────────────────────

/** Read the track list Spotify ships inside its public embed page (`__NEXT_DATA__`). */
export function parseSpotifyEmbed(html: string, ref: CollectionRef): CollectionResult | null {
  const m = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html);
  if (!m) return null;
  let entity: any;
  try { entity = JSON.parse(m[1])?.props?.pageProps?.state?.data?.entity; } catch { return null; }
  if (!entity || typeof entity !== "object") return null;

  const cover = biggestImage(entity.visualIdentity?.image ?? entity.coverArt?.sources);
  const title = clean(entity.title || entity.name);
  const collectionArtist = ref.kind === "artist" ? title : clean(entity.subtitle);
  const release = dateOf(entity.releaseDate?.isoString ?? entity.releaseDate);
  const tracks: CollectionTrack[] = [];
  for (const t of Array.isArray(entity.trackList) ? entity.trackList : []) {
    const id = /^spotify:track:([A-Za-z0-9]{22})$/.exec(String(t?.uri ?? ""))?.[1];
    const name = clean(t?.title);
    if (!id || !name) continue;
    tracks.push({
      platform: "spotify",
      url: `https://open.spotify.com/track/${id}`,
      platformTrackId: id,
      title: name,
      artist: clean(t?.subtitle),
      durationSeconds: positiveSeconds(t?.duration),
      explicit: typeof t?.isExplicit === "boolean" ? t.isExplicit : undefined,
      ...(ref.kind === "album" ? { albumTitle: title, albumId: ref.id, coverArtUrl: cover, ...(release ? { releaseDate: release } : {}) } : {}),
    });
  }
  if (!title && !tracks.length) return null;
  const notes: string[] = [];
  const complete = ref.kind !== "artist";
  if (!complete) notes.push("Without Spotify API keys only the profile's top tracks are public. Paste each album link, or ask the site owner to add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET for the full discography.");
  notes.push("Spotify's public page does not include ISRC, UPC or label.");
  return { ref, title, artist: collectionArtist, coverArtUrl: cover, via: "spotify-embed", complete, notes, tracks };
}

// ── Spotify Web API ──────────────────────────────────────────────────────────

/** Map a full Spotify `GET /v1/albums/{id}` response to tracks. */
export function mapSpotifyAlbum(album: any): CollectionTrack[] {
  if (!album || typeof album !== "object") return [];
  const albumTitle = clean(album.name);
  const cover = biggestImage(album.images);
  const releaseDate = dateOf(album.release_date);
  const label = clean(album.label, 200) || undefined;
  const upc = clean(album.external_ids?.upc, 20) || undefined;
  const items = Array.isArray(album.tracks?.items) ? album.tracks.items : [];
  return items.flatMap((t: any): CollectionTrack[] => {
    const id = typeof t?.id === "string" && SPOTIFY_ID.test(t.id) ? t.id : "";
    const name = clean(t?.name);
    if (!id || !name) return [];
    return [{
      platform: "spotify",
      url: `https://open.spotify.com/track/${id}`,
      platformTrackId: id,
      title: name,
      artist: (Array.isArray(t.artists) ? t.artists : []).map((a: any) => clean(a?.name)).filter(Boolean).join(", "),
      durationSeconds: positiveSeconds(t.duration_ms),
      explicit: typeof t.explicit === "boolean" ? t.explicit : undefined,
      isrc: isrcOf(t.external_ids?.isrc),
      albumTitle: albumTitle || undefined,
      albumId: typeof album.id === "string" ? album.id : undefined,
      upc, label, releaseDate,
      trackNumber: Number.isInteger(t.track_number) ? t.track_number : undefined,
      discNumber: Number.isInteger(t.disc_number) ? t.disc_number : undefined,
      coverArtUrl: cover,
    }];
  });
}

/** Fill ISRCs from a `GET /v1/tracks?ids=` response. */
export function applySpotifyIsrcs(tracks: CollectionTrack[], response: any): number {
  const byId = new Map<string, string>();
  for (const t of Array.isArray(response?.tracks) ? response.tracks : []) {
    const isrc = isrcOf(t?.external_ids?.isrc);
    if (t?.id && isrc) byId.set(t.id, isrc);
  }
  let filled = 0;
  for (const t of tracks) {
    const isrc = byId.get(t.platformTrackId);
    if (isrc && !t.isrc) { t.isrc = isrc; filled++; }
  }
  return filled;
}

// ── Apple Music (iTunes Lookup API) ──────────────────────────────────────────

/** Apple serves artwork at any size: swap the 100x100 thumbnail for a 1000x1000 one. */
export function appleArtwork(url: unknown): string | undefined {
  if (typeof url !== "string" || !url.startsWith("https://")) return undefined;
  return url.replace(/\/\d+x\d+(bb)?\.(jpg|png|webp)$/i, "/1000x1000bb.$2");
}

/** Map an iTunes Lookup response (`entity=song`) to tracks. */
export function mapItunesSongs(json: any, country = "us"): CollectionTrack[] {
  const results = Array.isArray(json?.results) ? json.results : [];
  return results.flatMap((r: any): CollectionTrack[] => {
    if (r?.wrapperType !== "track" || r?.kind !== "song") return [];
    const id = Number.isSafeInteger(r.trackId) ? String(r.trackId) : "";
    const name = clean(r.trackName);
    if (!id || !name) return [];
    return [{
      platform: "apple_music",
      url: `https://music.apple.com/${country}/song/${id}`,
      platformTrackId: id,
      title: name,
      artist: clean(r.artistName),
      durationSeconds: positiveSeconds(r.trackTimeMillis),
      explicit: r.trackExplicitness === "explicit" ? true : r.trackExplicitness === "notExplicit" ? false : undefined,
      albumTitle: clean(r.collectionName) || undefined,
      albumId: Number.isSafeInteger(r.collectionId) ? String(r.collectionId) : undefined,
      releaseDate: dateOf(r.releaseDate),
      trackNumber: Number.isInteger(r.trackNumber) ? r.trackNumber : undefined,
      discNumber: Number.isInteger(r.discNumber) ? r.discNumber : undefined,
      genre: clean(r.primaryGenreName, 80) || undefined,
      coverArtUrl: appleArtwork(r.artworkUrl100),
    }];
  });
}

/** The collection / artist header row from an iTunes Lookup response. */
export function itunesHeader(json: any): { title: string; artist: string; coverArtUrl?: string } | null {
  const first = Array.isArray(json?.results) ? json.results.find((r: any) => r?.wrapperType === "collection" || r?.wrapperType === "artist") : null;
  if (!first) return null;
  if (first.wrapperType === "artist") return { title: clean(first.artistName), artist: clean(first.artistName) };
  return { title: clean(first.collectionName), artist: clean(first.artistName), coverArtUrl: appleArtwork(first.artworkUrl100) };
}

/** Album ids from an iTunes Lookup response (`entity=album`). */
export function itunesAlbumIds(json: any): string[] {
  const results = Array.isArray(json?.results) ? json.results : [];
  return results
    .filter((r: any) => r?.wrapperType === "collection" && Number.isSafeInteger(r.collectionId))
    .map((r: any) => String(r.collectionId));
}

// ── Shared ───────────────────────────────────────────────────────────────────

const titleKey = (s: string) =>
  s.normalize("NFKC").toLowerCase().replace(new RegExp("[^\\p{L}\\p{N}]+", "gu"), " ").trim();

/**
 * Drop repeats: the same recording often appears on a single, then the album, then a deluxe.
 * Same ISRC = same recording. Without ISRC, same title and duration within 1 s.
 * The first copy wins (callers list albums before singles).
 */
export function dedupeCollectionTracks(tracks: CollectionTrack[]): { tracks: CollectionTrack[]; duplicates: number } {
  const out: CollectionTrack[] = [];
  const seenIds = new Set<string>();
  const seenIsrc = new Set<string>();
  let duplicates = 0;
  for (const t of tracks) {
    if (seenIds.has(t.platformTrackId)) { duplicates++; continue; }
    if (t.isrc && seenIsrc.has(t.isrc)) { duplicates++; continue; }
    const key = titleKey(t.title);
    const same = out.find((o) => titleKey(o.title) === key &&
      (!o.isrc || !t.isrc) &&
      o.durationSeconds != null && t.durationSeconds != null &&
      Math.abs(o.durationSeconds - t.durationSeconds) <= 1);
    if (same) {
      // Keep facts the later copy has and the first lacks.
      same.isrc ??= t.isrc;
      same.upc ??= t.upc;
      same.label ??= t.label;
      same.genre ??= t.genre;
      duplicates++;
      continue;
    }
    seenIds.add(t.platformTrackId);
    if (t.isrc) seenIsrc.add(t.isrc);
    out.push(t);
  }
  return { tracks: out, duplicates };
}
