/**
 * Whole-release / whole-profile link import — the fetching half.
 *
 * Spotify: uses the official Web API when SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET
 * are set (full discography, ISRC, UPC, label, release dates). Without keys it reads
 * the public embed page, which lists a whole album or playlist, or an artist's top tracks.
 *
 * Apple Music: Apple's public iTunes Lookup API (no key). Gives genre, release date,
 * track and disc numbers and full-size artwork.
 *
 * Every request goes through safeRemoteFetch, which pins DNS to public addresses.
 */
import { safeRemoteFetch } from "./safe-remote-fetch";
import {
  MAX_COLLECTION_RELEASES, MAX_COLLECTION_TRACKS,
  applySpotifyIsrcs, dedupeCollectionTracks, describeCollection, itunesAlbumIds, itunesHeader,
  mapItunesSongs, mapSpotifyAlbum, parseSpotifyEmbed,
  type CollectionRef, type CollectionResult, type CollectionTrack,
} from "./dsp-collection-parse";

export class CollectionError extends Error {
  constructor(message: string, readonly status = 422) { super(message); }
}

type Fetcher = typeof safeRemoteFetch;

const SPOTIFY_HOSTS = new Set(["open.spotify.com", "api.spotify.com", "accounts.spotify.com"]);
const APPLE_HOSTS = new Set(["itunes.apple.com"]);
const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

async function getJson(fetcher: Fetcher, url: string, hosts: Set<string>, headers: Record<string, string> = {}): Promise<any> {
  const res = await fetcher(url, {
    headers: { Accept: "application/json", "User-Agent": "Artispreneur-Catalog/1.0", ...headers },
    maxBytes: 3 * 1024 * 1024, maxRedirects: 0, allowedHost: (h) => hosts.has(h),
  });
  if (res.status === 429) throw new CollectionError("The platform is rate limiting us. Try again in a minute.", 429);
  if (res.status < 200 || res.status >= 300) throw new CollectionError(`The platform answered HTTP ${res.status}.`, 502);
  try { return JSON.parse(res.body.toString("utf8")); } catch { throw new CollectionError("The platform sent an unreadable answer.", 502); }
}

/** Run `work` over `items`, `limit` at a time, keeping order. */
async function pool<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await work(items[i]); }
  }));
  return out;
}

// ── Spotify ──────────────────────────────────────────────────────────────────

export function spotifyKeys(env: Record<string, string | undefined> = process.env): { id: string; secret: string } | null {
  const id = env.SPOTIFY_CLIENT_ID?.trim(), secret = env.SPOTIFY_CLIENT_SECRET?.trim();
  return id && secret ? { id, secret } : null;
}

let tokenCache: { token: string; expires: number; key: string } | null = null;

async function spotifyToken(fetcher: Fetcher, keys: { id: string; secret: string }): Promise<string> {
  if (tokenCache && tokenCache.key === keys.id && tokenCache.expires > Date.now() + 60_000) return tokenCache.token;
  const res = await fetcher("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keys.id}:${keys.secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    maxBytes: 64 * 1024, maxRedirects: 0, allowedHost: (h) => SPOTIFY_HOSTS.has(h),
  });
  let data: any = null;
  try { data = JSON.parse(res.body.toString("utf8")); } catch { /* handled below */ }
  if (res.status !== 200 || typeof data?.access_token !== "string") throw new CollectionError("Spotify keys were refused.", 502);
  tokenCache = { token: data.access_token, expires: Date.now() + Math.max(60, Number(data.expires_in) || 3600) * 1000, key: keys.id };
  return data.access_token;
}

async function spotifyApiAlbum(fetcher: Fetcher, auth: Record<string, string>, id: string): Promise<any> {
  const album = await getJson(fetcher, `https://api.spotify.com/v1/albums/${id}`, SPOTIFY_HOSTS, auth);
  // Albums over 50 tracks page their track list.
  let next: unknown = album?.tracks?.next;
  let pages = 0;
  while (typeof next === "string" && next.startsWith("https://api.spotify.com/") && pages++ < 5) {
    const page = await getJson(fetcher, next, SPOTIFY_HOSTS, auth);
    album.tracks.items.push(...(Array.isArray(page?.items) ? page.items : []));
    next = page?.next;
  }
  return album;
}

async function spotifyViaApi(fetcher: Fetcher, ref: CollectionRef, keys: { id: string; secret: string }): Promise<CollectionResult> {
  const auth = { Authorization: `Bearer ${await spotifyToken(fetcher, keys)}` };
  const notes: string[] = [];
  let tracks: CollectionTrack[] = [];
  let title = "", artist = "", cover: string | undefined, complete = true;

  if (ref.kind === "album") {
    const album = await spotifyApiAlbum(fetcher, auth, ref.id);
    tracks = mapSpotifyAlbum(album);
    title = String(album?.name ?? "");
    artist = (album?.artists ?? []).map((a: any) => a?.name).filter(Boolean).join(", ");
    cover = tracks[0]?.coverArtUrl;
  } else if (ref.kind === "artist") {
    const profile = await getJson(fetcher, `https://api.spotify.com/v1/artists/${ref.id}`, SPOTIFY_HOSTS, auth);
    title = artist = String(profile?.name ?? "");
    cover = Array.isArray(profile?.images) ? profile.images[0]?.url : undefined;
    const releaseIds: string[] = [];
    let next: unknown = `https://api.spotify.com/v1/artists/${ref.id}/albums?include_groups=album,single&limit=50`;
    while (typeof next === "string" && next.startsWith("https://api.spotify.com/") && releaseIds.length < MAX_COLLECTION_RELEASES) {
      const page = await getJson(fetcher, next, SPOTIFY_HOSTS, auth);
      for (const a of Array.isArray(page?.items) ? page.items : []) if (typeof a?.id === "string") releaseIds.push(a.id);
      next = page?.next;
    }
    if (typeof next === "string" || releaseIds.length > MAX_COLLECTION_RELEASES) {
      complete = false;
      notes.push(`Read the newest ${MAX_COLLECTION_RELEASES} releases. Paste older album links to add the rest.`);
    }
    const albums = await pool(releaseIds.slice(0, MAX_COLLECTION_RELEASES), 4, (id) => spotifyApiAlbum(fetcher, auth, id).catch(() => null));
    // Only keep tracks this artist is credited on (compilations list other artists' tracks too).
    for (const album of albums) {
      if (!album) continue;
      const credited = new Set<string>((album.tracks?.items ?? [])
        .filter((t: any) => (t?.artists ?? []).some((a: any) => a?.id === ref.id))
        .map((t: any) => t.id));
      tracks.push(...mapSpotifyAlbum(album).filter((t) => credited.has(t.platformTrackId)));
    }
  } else {
    // Playlists: the public embed page is enough and avoids API scope limits.
    return spotifyViaEmbed(fetcher, ref);
  }

  // ISRCs live on the full track object. Best effort: some API plans do not return them.
  const missing = tracks.filter((t) => !t.isrc).map((t) => t.platformTrackId);
  let filled = 0, isrcFailed = false;
  for (let i = 0; i < missing.length && !isrcFailed; i += 50) {
    try {
      filled += applySpotifyIsrcs(tracks, await getJson(fetcher, `https://api.spotify.com/v1/tracks?ids=${missing.slice(i, i + 50).join(",")}`, SPOTIFY_HOSTS, auth));
    } catch { isrcFailed = true; }
  }
  if (missing.length && (isrcFailed || filled === 0) && !tracks.some((t) => t.isrc)) notes.push("Spotify did not return ISRCs for these tracks.");
  return { ref, title, artist, coverArtUrl: cover, via: "spotify-api", complete, notes, tracks };
}

async function spotifyViaEmbed(fetcher: Fetcher, ref: CollectionRef): Promise<CollectionResult> {
  const res = await fetcher(`https://open.spotify.com/embed/${ref.kind}/${ref.id}`, {
    headers: { "User-Agent": BROWSER_UA, Accept: "text/html" },
    maxBytes: 3 * 1024 * 1024, maxRedirects: 0, allowedHost: (h) => SPOTIFY_HOSTS.has(h),
  });
  if (res.status === 404) throw new CollectionError("Spotify could not find that link. Check it is public.", 404);
  if (res.status < 200 || res.status >= 300) throw new CollectionError(`Spotify answered HTTP ${res.status}.`, 502);
  const parsed = parseSpotifyEmbed(res.body.toString("utf8"), ref);
  if (!parsed) throw new CollectionError("Spotify's public page did not include a track list.", 502);
  return parsed;
}

// ── Apple Music ──────────────────────────────────────────────────────────────

async function appleLookup(fetcher: Fetcher, ref: CollectionRef): Promise<CollectionResult> {
  const country = ref.country ?? "us";
  const base = `https://itunes.apple.com/lookup?country=${encodeURIComponent(country)}`;
  const notes: string[] = ["Apple's public lookup does not include ISRC or label. Add them from your distributor."];
  let complete = true;

  if (ref.kind === "album") {
    const json = await getJson(fetcher, `${base}&id=${ref.id}&entity=song&limit=200`, APPLE_HOSTS);
    const header = itunesHeader(json);
    if (!header) throw new CollectionError("Apple Music could not find that album in this country's store.", 404);
    return { ref, ...header, via: "itunes-lookup", complete, notes, tracks: mapItunesSongs(json, country) };
  }

  const albumsJson = await getJson(fetcher, `${base}&id=${ref.id}&entity=album&limit=200`, APPLE_HOSTS);
  const header = itunesHeader(albumsJson);
  if (!header) throw new CollectionError("Apple Music could not find that artist in this country's store.", 404);
  const albumIds = itunesAlbumIds(albumsJson);
  if (albumIds.length > MAX_COLLECTION_RELEASES) {
    complete = false;
    notes.push(`Read ${MAX_COLLECTION_RELEASES} of ${albumIds.length} releases. Paste other album links to add the rest.`);
  }
  const pages = await pool(albumIds.slice(0, MAX_COLLECTION_RELEASES), 4, (id) =>
    getJson(fetcher, `${base}&id=${id}&entity=song&limit=200`, APPLE_HOSTS).catch(() => null));
  const tracks: CollectionTrack[] = [];
  for (const page of pages) {
    if (!page) { complete = false; continue; }
    // Keep songs by this artist only (features on other people's albums are listed under them).
    tracks.push(...mapItunesSongs(page, country).filter((t) => {
      const row = page.results.find((r: any) => String(r?.trackId) === t.platformTrackId);
      return String(row?.artistId) === ref.id || t.artist.toLowerCase().includes(header.artist.toLowerCase());
    }));
  }
  if (pages.some((p) => !p)) notes.push("Some releases could not be read. Try again later for the rest.");
  return { ref, title: header.title, artist: header.artist, via: "itunes-lookup", complete, notes, tracks };
}

// ── Entry point ──────────────────────────────────────────────────────────────

/** Fetch every track behind an album / artist / playlist link. */
export async function fetchCollection(
  ref: CollectionRef,
  options: { env?: Record<string, string | undefined>; fetcher?: Fetcher } = {},
): Promise<CollectionResult> {
  const fetcher = options.fetcher ?? safeRemoteFetch;
  let result: CollectionResult;
  if (ref.platform === "spotify") {
    const keys = spotifyKeys(options.env);
    if (keys) {
      try { result = await spotifyViaApi(fetcher, ref, keys); }
      catch (err) {
        // Keys wrong or plan limited: the public page still works for albums and playlists.
        result = await spotifyViaEmbed(fetcher, ref);
        result.notes.unshift(`Spotify API unavailable (${err instanceof Error ? err.message : "error"}); used the public page instead.`);
      }
    } else {
      result = await spotifyViaEmbed(fetcher, ref);
    }
  } else {
    result = await appleLookup(fetcher, ref);
  }

  const { tracks, duplicates } = dedupeCollectionTracks(result.tracks);
  if (duplicates) result.notes.push(`${duplicates} repeat listing${duplicates === 1 ? "" : "s"} (same recording on a single and an album) folded together.`);
  if (tracks.length > MAX_COLLECTION_TRACKS) {
    result.complete = false;
    result.notes.push(`Showing the first ${MAX_COLLECTION_TRACKS} of ${tracks.length} tracks.`);
  }
  result.tracks = tracks.slice(0, MAX_COLLECTION_TRACKS);
  if (!result.tracks.length) throw new CollectionError(`No public tracks found on that ${describeCollection(ref)}.`, 404);
  return result;
}

/** Test hook. */
export function resetSpotifyTokenCache() { tokenCache = null; }
