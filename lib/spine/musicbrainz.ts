/**
 * Live, zero-key public registry lookups for recordings.
 *
 * - MusicBrainz (https://musicbrainz.org/doc/MusicBrainz_API): ISRC lookup and
 *   recording search. Free, no key, 1 request/second, descriptive User-Agent.
 * - Apple iTunes Search API (https://itunes.apple.com/search): public store
 *   catalog search by title and artist. Free, no key. It cannot search by
 *   ISRC, so it confirms a store listing, not an identifier.
 *
 * What this proves and what it does not:
 *   - A MusicBrainz ISRC hit means a public, community-maintained database
 *     links this ISRC to a recording. It is not proof of DSP delivery, and a
 *     miss does not mean the ISRC is invalid (coverage is incomplete).
 *   - PRO repertories (Songview), The MLC and SoundExchange are not checked
 *     here: they need a login or an approved API key (MLC_API_KEY), so every
 *     result lists them as manual checks with their public search links.
 *
 * Every network call is injected (fetchImpl) so tests never touch the network,
 * times out on its own, and turns any failure into state "error", never a guess.
 */
import { normalizeIsrc } from "@/lib/royalty-check/check";

export const MUSICBRAINZ_USER_AGENT = "Artispreneur/1.0 (https://www.artispreneur.com)";
export const MUSICBRAINZ_BASE = "https://musicbrainz.org/ws/2";
export const ITUNES_SEARCH_BASE = "https://itunes.apple.com/search";
const DEFAULT_TIMEOUT_MS = 6000;

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface LookupOptions {
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  now?: () => Date;
}

export interface MbRelease {
  id: string;
  title: string;
  date: string | null;
  country: string | null;
  status: string | null;
}

export interface MbRecording {
  id: string;
  title: string;
  artists: string[];
  length_seconds: number | null;
  first_release_date: string | null;
  isrcs: string[];
  releases: MbRelease[];
  url: string;
}

export type MbIsrcResult =
  | { state: "invalid"; isrc: string; message: string }
  | { state: "found"; isrc: string; recordings: MbRecording[]; source_url: string; checked_at: string }
  | { state: "missing"; isrc: string; recordings: []; source_url: string; checked_at: string }
  | { state: "error"; isrc: string; message: string; source_url: string; checked_at: string };

export interface StoreMatch {
  store: "apple_music";
  track: string;
  artist: string;
  collection: string | null;
  release_date: string | null;
  url: string | null;
  isrc_verified: false;
}

export type StoreSearchResult =
  | { state: "found"; matches: StoreMatch[]; source_url: string; checked_at: string }
  | { state: "missing"; matches: []; source_url: string; checked_at: string }
  | { state: "error"; message: string; source_url: string; checked_at: string };

function asString(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

async function getJson(url: string, opts: LookupOptions, headers: Record<string, string>): Promise<{ status: number; body: unknown }> {
  const fetchImpl = opts.fetchImpl ?? (globalThis.fetch as FetchLike);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, { headers, signal: controller.signal, cache: "no-store" } as RequestInit);
    if (!res.ok) return { status: res.status, body: null };
    return { status: res.status, body: await res.json() };
  } finally {
    clearTimeout(timer);
  }
}

function mbHeaders(): Record<string, string> {
  return { "User-Agent": MUSICBRAINZ_USER_AGENT, Accept: "application/json" };
}

function mapRecording(raw: Record<string, unknown>): MbRecording | null {
  const id = asString(raw.id);
  const title = asString(raw.title);
  if (!id || !title) return null;
  const credits = Array.isArray(raw["artist-credit"]) ? (raw["artist-credit"] as Record<string, unknown>[]) : [];
  const artists = credits
    .map((c) => asString(c.name) ?? asString((c.artist as Record<string, unknown> | undefined)?.name))
    .filter((n): n is string => Boolean(n));
  const releases = (Array.isArray(raw.releases) ? (raw.releases as Record<string, unknown>[]) : [])
    .map((r) => ({ id: asString(r.id) ?? "", title: asString(r.title) ?? "", date: asString(r.date), country: asString(r.country), status: asString(r.status) }))
    .filter((r) => r.id && r.title)
    .slice(0, 10);
  const length = typeof raw.length === "number" && Number.isFinite(raw.length) ? Math.round(raw.length / 1000) : null;
  const isrcs = Array.isArray(raw.isrcs) ? (raw.isrcs as unknown[]).filter((x): x is string => typeof x === "string") : [];
  return { id, title, artists, length_seconds: length, first_release_date: asString(raw["first-release-date"]), isrcs, releases, url: `https://musicbrainz.org/recording/${id}` };
}

/** Look one ISRC up on MusicBrainz. Never throws. */
export async function lookupIsrcOnMusicBrainz(rawIsrc: string, opts: LookupOptions = {}): Promise<MbIsrcResult> {
  const isrc = normalizeIsrc(rawIsrc ?? "");
  const checked_at = (opts.now?.() ?? new Date()).toISOString();
  if (!isrc) return { state: "invalid", isrc: String(rawIsrc ?? "").slice(0, 40), message: "Not a valid ISRC. Use 12 characters: CC-XXX-YY-NNNNN (country, registrant, year, designation)." };
  const source_url = `${MUSICBRAINZ_BASE}/isrc/${isrc}?fmt=json&inc=artists+releases`;
  try {
    const { status, body } = await getJson(source_url, opts, mbHeaders());
    if (status === 404) return { state: "missing", isrc, recordings: [], source_url, checked_at };
    if (status === 400) return { state: "invalid", isrc, message: "MusicBrainz rejected this ISRC as malformed." };
    if (!body || typeof body !== "object") return { state: "error", isrc, message: `MusicBrainz returned HTTP ${status}.`, source_url, checked_at };
    const recordings = (Array.isArray((body as Record<string, unknown>).recordings) ? ((body as Record<string, unknown>).recordings as Record<string, unknown>[]) : [])
      .map(mapRecording)
      .filter((r): r is MbRecording => r !== null)
      .slice(0, 10);
    return recordings.length
      ? { state: "found", isrc, recordings, source_url, checked_at }
      : { state: "missing", isrc, recordings: [], source_url, checked_at };
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    return { state: "error", isrc, message: aborted ? "MusicBrainz did not answer in time." : "MusicBrainz could not be reached.", source_url, checked_at };
  }
}

/** Lucene-escape a user value for a MusicBrainz query field. */
function mbQuote(v: string): string {
  return `"${v.replace(/[\\"]/g, " ").trim()}"`;
}

/** Search MusicBrainz recordings by title (and artist). Never throws. */
export async function searchRecordingsOnMusicBrainz(
  input: { title: string; artist?: string | null; limit?: number },
  opts: LookupOptions = {},
): Promise<{ state: "found" | "missing" | "error"; recordings: MbRecording[]; source_url: string; checked_at: string; message?: string }> {
  const checked_at = (opts.now?.() ?? new Date()).toISOString();
  const parts = [`recording:${mbQuote(input.title)}`];
  if (input.artist) parts.push(`artist:${mbQuote(input.artist)}`);
  const source_url = `${MUSICBRAINZ_BASE}/recording?query=${encodeURIComponent(parts.join(" AND "))}&limit=${Math.min(Math.max(input.limit ?? 5, 1), 10)}&fmt=json`;
  try {
    const { status, body } = await getJson(source_url, opts, mbHeaders());
    if (!body || typeof body !== "object") return { state: "error", recordings: [], source_url, checked_at, message: `MusicBrainz returned HTTP ${status}.` };
    const recordings = (Array.isArray((body as Record<string, unknown>).recordings) ? ((body as Record<string, unknown>).recordings as Record<string, unknown>[]) : [])
      .map(mapRecording)
      .filter((r): r is MbRecording => r !== null);
    return { state: recordings.length ? "found" : "missing", recordings, source_url, checked_at };
  } catch {
    return { state: "error", recordings: [], source_url, checked_at, message: "MusicBrainz could not be reached." };
  }
}

function norm(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\(.*?\)|\[.*?\]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

/** Search the public Apple Music / iTunes catalog for a title + artist. Never throws. */
export async function searchAppleMusic(
  input: { title: string; artist?: string | null; country?: string },
  opts: LookupOptions = {},
): Promise<StoreSearchResult> {
  const checked_at = (opts.now?.() ?? new Date()).toISOString();
  const term = [input.title, input.artist ?? ""].join(" ").trim();
  const country = /^[A-Za-z]{2}$/.test(input.country ?? "") ? (input.country as string).toUpperCase() : "US";
  const source_url = `${ITUNES_SEARCH_BASE}?term=${encodeURIComponent(term)}&entity=song&limit=10&country=${country}`;
  try {
    const { status, body } = await getJson(source_url, opts, { Accept: "application/json", "User-Agent": MUSICBRAINZ_USER_AGENT });
    if (!body || typeof body !== "object") return { state: "error", message: `Apple search returned HTTP ${status}.`, source_url, checked_at };
    const wantTitle = norm(input.title);
    const wantArtist = input.artist ? norm(input.artist) : null;
    const matches = (Array.isArray((body as Record<string, unknown>).results) ? ((body as Record<string, unknown>).results as Record<string, unknown>[]) : [])
      .filter((r) => {
        const t = norm(asString(r.trackName) ?? "");
        const a = norm(asString(r.artistName) ?? "");
        return t === wantTitle && (!wantArtist || a.includes(wantArtist) || wantArtist.includes(a));
      })
      .slice(0, 5)
      .map((r): StoreMatch => ({
        store: "apple_music",
        track: asString(r.trackName) ?? "",
        artist: asString(r.artistName) ?? "",
        collection: asString(r.collectionName),
        release_date: asString(r.releaseDate)?.slice(0, 10) ?? null,
        url: asString(r.trackViewUrl),
        isrc_verified: false,
      }));
    return matches.length ? { state: "found", matches, source_url, checked_at } : { state: "missing", matches: [], source_url, checked_at };
  } catch {
    return { state: "error", message: "Apple search could not be reached.", source_url, checked_at };
  }
}

/** The registries we do NOT check live, with where the artist checks them. */
export const MANUAL_REGISTRY_CHECKS = [
  { registry: "pro_repertory", name: "ASCAP / BMI repertory (Songview)", url: "https://www.ascap.com/repertory", reason: "No public API; search the repertory site by title." },
  { registry: "mlc", name: "The MLC", url: "https://portal.themlc.com/search", reason: "Live lookup needs an approved MLC Data Access Hub key (MLC_API_KEY); until then, search the public portal." },
  { registry: "soundexchange", name: "SoundExchange ISRC search", url: "https://isrc.soundexchange.com/", reason: "The Repertoire API needs approval; the ISRC search site is public." },
] as const;

export interface VerifyInput {
  isrc?: string | null;
  title?: string | null;
  artist?: string | null;
  check_store?: boolean;
}

export interface VerifyResult {
  query: { isrc: string | null; title: string | null; artist: string | null };
  verdict: "verified_live" | "not_found_live" | "mismatch" | "invalid_isrc" | "lookup_error" | "store_listing_only";
  summary: string;
  musicbrainz: MbIsrcResult | Awaited<ReturnType<typeof searchRecordingsOnMusicBrainz>> | null;
  apple_music: StoreSearchResult | null;
  title_match: boolean | null;
  verified_live: string[];
  not_verified: { registry: string; name: string; url: string; reason: string }[];
  limitations: string;
}

const LIMITATIONS =
  "MusicBrainz is a public, community-maintained database: a match shows the ISRC is publicly linked to that recording, not that a distributor delivered it or that royalties are registered. A miss is not proof the ISRC is wrong. Apple results match title and artist only. Performing-rights, mechanical and neighbouring-rights registrations are not checked live; use the links in not_verified.";

/**
 * Verify an ISRC (and optionally title/artist) against live public sources.
 * Needs at least an ISRC or a title. Never throws, never fabricates.
 */
export async function verifyIsrcRelease(input: VerifyInput, opts: LookupOptions = {}): Promise<VerifyResult> {
  const title = asString(input.title);
  const artist = asString(input.artist);
  const rawIsrc = asString(input.isrc);
  const isrc = rawIsrc ? normalizeIsrc(rawIsrc) || null : null;
  const base = { query: { isrc: isrc ?? rawIsrc, title, artist }, not_verified: MANUAL_REGISTRY_CHECKS.map((m) => ({ ...m })), limitations: LIMITATIONS };

  if (rawIsrc && !isrc) {
    return { ...base, verdict: "invalid_isrc", summary: "That is not a valid ISRC (12 characters: CC-XXX-YY-NNNNN). Fix it before delivery; stores reject malformed ISRCs.", musicbrainz: null, apple_music: null, title_match: null, verified_live: [] };
  }

  let musicbrainz: VerifyResult["musicbrainz"] = null;
  let titleMatch: boolean | null = null;
  if (isrc) {
    const mb = await lookupIsrcOnMusicBrainz(isrc, opts);
    musicbrainz = mb;
    if (mb.state === "found" && title) {
      titleMatch = mb.recordings.some((r) => norm(r.title) === norm(title));
    }
  } else if (title) {
    musicbrainz = await searchRecordingsOnMusicBrainz({ title, artist, limit: 5 }, opts);
  }

  const wantStore = input.check_store !== false && Boolean(title);
  const apple = wantStore && title ? await searchAppleMusic({ title, artist }, opts) : null;

  const verified: string[] = [];
  if (musicbrainz && musicbrainz.state === "found") verified.push(isrc ? `MusicBrainz links ISRC ${isrc} to a recording` : "MusicBrainz has a recording with this title");
  if (apple && apple.state === "found") verified.push("Apple Music lists a track with this title and artist");

  let verdict: VerifyResult["verdict"];
  let summary: string;
  if (isrc && musicbrainz?.state === "found") {
    if (titleMatch === false) {
      verdict = "mismatch";
      const titles = (musicbrainz as Extract<MbIsrcResult, { state: "found" }>).recordings.map((r) => r.title).join(", ");
      summary = `ISRC ${isrc} is linked on MusicBrainz to "${titles}", not "${title}". Check the ISRC before delivery: a wrong ISRC sends royalties to the wrong recording.`;
    } else {
      verdict = "verified_live";
      summary = `ISRC ${isrc} is publicly linked on MusicBrainz${titleMatch ? ` to "${title}"` : ""}.`;
    }
  } else if (musicbrainz?.state === "error" || (!musicbrainz && apple?.state === "error")) {
    verdict = "lookup_error";
    summary = "A live source could not be reached right now. Nothing was assumed; try again in a minute.";
  } else if (apple?.state === "found") {
    verdict = "store_listing_only";
    summary = isrc ? `ISRC ${isrc} is not on MusicBrainz yet, but Apple Music lists a matching track. Add the recording to MusicBrainz or confirm the ISRC with your distributor.` : "Apple Music lists a matching track. Add the ISRC to verify the identifier itself.";
  } else if (!isrc && musicbrainz?.state === "found") {
    verdict = "verified_live";
    summary = "MusicBrainz has a recording with this title. Add the ISRC to verify the identifier itself.";
  } else {
    verdict = "not_found_live";
    summary = isrc ? `ISRC ${isrc} is not on MusicBrainz${apple ? " and no matching Apple Music listing was found" : ""}. New or unreleased recordings often are not listed yet.` : "No live public listing was found for this title.";
  }

  return { ...base, verdict, summary, musicbrainz, apple_music: apple, title_match: titleMatch, verified_live: verified };
}

/** Sequentially verify up to `max` songs (MusicBrainz allows ~1 request/second). */
export async function verifySongsLive(
  songs: { title: string; isrc: string }[],
  opts: LookupOptions & { max?: number; delayMs?: number } = {},
): Promise<Array<{ title: string; isrc: string; verdict: VerifyResult["verdict"]; summary: string; musicbrainz_url: string | null }>> {
  const out: Array<{ title: string; isrc: string; verdict: VerifyResult["verdict"]; summary: string; musicbrainz_url: string | null }> = [];
  const withIsrc = songs.filter((s) => s.isrc).slice(0, opts.max ?? 5);
  for (let i = 0; i < withIsrc.length; i++) {
    const s = withIsrc[i];
    if (i > 0 && (opts.delayMs ?? 1100) > 0) await new Promise((r) => setTimeout(r, opts.delayMs ?? 1100));
    const r = await verifyIsrcRelease({ isrc: s.isrc, title: s.title, check_store: false }, opts);
    const mb = r.musicbrainz && "recordings" in r.musicbrainz && r.musicbrainz.recordings[0] ? r.musicbrainz.recordings[0].url : null;
    out.push({ title: s.title, isrc: s.isrc, verdict: r.verdict, summary: r.summary, musicbrainz_url: mb });
  }
  return out;
}
