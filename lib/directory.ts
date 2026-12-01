import {directoryIdentitySafe} from "./directory-identity";
/**
 * Directory data layer — real Supabase queries (Patrick's access tiers).
 *
 * - Browse (everyone): `directory_listings_public` (NO contact_email /
 *   contact_phone — enforced by the view, not by trust).
 * - Contacts (All-Access / Label): `directory_listings` when callers pass
 *   `authed: true` after hasDirectoryUnlock.
 *
 * All queries run server-side with the service-role client; callers pass
 * `authed` (meaning contacts-entitled) and this module picks the source. Full-text-ish search, facets,
 * sorting, and pagination included.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const PUBLIC_TABLE = "directory_listings_public";
export const FULL_TABLE = "directory_listings";

export type VerificationStatus = "valid" | "invalid" | "unchecked" | "bounced";

/**
 * Canonical category labels. Keys are raw DB values; the value is the display
 * label they roll up under. The directory data came from several imports, so
 * near-duplicate labels exist ("Podcasts" vs "Music Podcasts"). Aliases roll
 * Music-* variants under marketing labels (Podcasts, Magazines, Reviewers). Add rows here
 * as new variants are discovered — anything not listed passes through
 * unchanged, so unknown categories never break the UI.
 */
const CATEGORY_ALIASES: Record<string, string> = {
  // Prefer marketing display labels; roll Music-* DB variants under them.
  "Music Podcasts": "Podcasts",
  "Music Magazines": "Magazines",
  "Music Reviewers": "Reviewers",
};

/** Map a raw DB category to its canonical display label. */
export function canonicalCategory(raw: string | null | undefined): string {
  const v = (raw ?? "").trim();
  return CATEGORY_ALIASES[v] ?? v;
}

/**
 * All raw DB values that roll up under a canonical label — used to expand
 * category filters so "Podcasts" matches both "Podcasts" and "Music Podcasts".
 */
export function categoryDbValues(canonical: string): string[] {
  const label = canonical.trim();
  const values = Object.entries(CATEGORY_ALIASES)
    .filter(([, target]) => target === label)
    .map(([raw]) => raw);
  if (!values.includes(label)) values.push(label);
  return values;
}

export interface DirectoryListing {
  id: string;
  name: string;
  category: string;
  city: string | null;
  state: string | null;
  genre: string[];
  url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  description: string | null;
  verified: boolean;
  source: string | null;
  verification_status: VerificationStatus;
  last_verified_at: string | null;
  bounce_count: number;
  created_at: string;
}

/** Public surface — same shape minus contact_email / contact_phone. */
export type DirectoryListingPublic = Omit<
  DirectoryListing,
  "contact_email" | "contact_phone"
>;

export type DirectorySortKey = "name" | "category" | "city" | "created_at" | "region";
export type SortDir = "asc" | "desc";

export interface DirectoryQuery {
  q?: string;
  category?: string;
  state?: string;
  genre?: string;
  verified?: boolean;
  verification_status?: "valid" | "invalid" | "unchecked" | "bounced";
  sort?: DirectorySortKey;
  dir?: SortDir;
  limit?: number;
  offset?: number;
}

export interface DirectoryPage<T> {
  results: T[];
  total: number;
}

const SORT_COLUMNS: Record<Exclude<DirectorySortKey, "region">, string> = {
  name: "name",
  category: "category",
  city: "city",
  created_at: "created_at",
};

/**
 * US state codes (incl. DC). Artispreneur is a US-artist platform: the default
 * "region" sort puts listings in these states first, then everything else —
 * so anonymous visitors see US results instead of UK press. US visitors get
 * user-region-first automatically; per-visitor non-US region priority would
 * need a region param plumbed through /api/directory (not wired yet).
 */
const US_STATE_CODES = new Set([
  "AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA",
  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM",
  "NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA",
  "WV","WI","WY",
]);

/** Resolve a raw sort param to a valid key. Default: region-first (US). */
function resolveSortKey(sort: string | undefined): DirectorySortKey {
  if (sort === "region") return "region";
  if (sort && sort in SORT_COLUMNS) return sort as DirectorySortKey;
  return "region";
}

/** Shared filter block for every directory query (search, segment counts). */
function applyDirectoryFilters(qb: any, query: DirectoryQuery): any {
  if (query.category) {
    // Expand canonical labels to every raw DB spelling they cover
    // (e.g. "Music Podcasts" matches both "Music Podcasts" and "Podcasts").
    const values = categoryDbValues(query.category);
    qb = values.length > 1 ? qb.in("category", values) : qb.eq("category", values[0]);
  }
  if (query.state) qb = qb.eq("state", query.state);
  if (query.genre) qb = qb.contains("genre", [query.genre]);
  if (query.verified !== undefined) qb = qb.eq("verified", query.verified);
  if (query.verification_status)
    qb = qb.eq("verification_status", query.verification_status);

  // Match each word across fields, rather than requiring a whole phrase in
  // one field ("Chicago venues" has city and category in separate columns).
  for (const term of directorySearchTerms(query.q ?? "")) {
    const pattern = `*${term}*`;
    qb = qb.or(
      `name.ilike.${pattern},city.ilike.${pattern},category.ilike.${pattern},description.ilike.${pattern},url.ilike.${pattern}`,
    );
  }
  return qb;
}

/** Bounded AND-of-words search, safe for PostgREST filter syntax. */
export function directorySearchTerms(input: string): string[] {
  return Array.from(new Set(sanitizeSearch(input).replace(/[^a-zA-Z0-9\s'\u0080-\uffff-]/g, " ").split(/\s+/)
    .map((word) => word.toLowerCase())
    .filter((word) => word && !["in", "near", "the", "for", "and"].includes(word))))
    .slice(0, 10);
}

/** Strip PostgREST `or=` metacharacters so user search text can't break the query. */
export function sanitizeSearch(q: string): string {
  return q.replace(/[,()]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
}

export function clampLimit(limit: number | undefined, max = 100): number {
  const n = Number.isFinite(limit) ? (limit as number) : 25;
  return Math.min(Math.max(Math.floor(n) || 25, 1), max);
}

/**
 * Upper bound for offset: deep offsets force the region-first path to run
 * its two exact-count queries and then window far into the table for an
 * empty page. The directory holds ~54k listings, so 100k already pages
 * past the end; anything deeper is abuse-shaped, not browsing.
 */
export const MAX_DIRECTORY_OFFSET = 100_000;

export function clampOffset(offset: number | undefined): number {
  const n = Number.isFinite(offset) ? Math.floor(offset as number) : 0;
  return Math.min(Math.max(n || 0, 0), MAX_DIRECTORY_OFFSET);
}

/**
 * Run a directory search. Returns rows shaped like the DB (flat
 * contact_email / contact_phone on the authed path).
 */
export async function searchDirectory(
  sb: SupabaseClient,
  query: DirectoryQuery,
  opts: { authed: boolean },
): Promise<DirectoryPage<DirectoryListing | DirectoryListingPublic>> {
  const table = opts.authed ? FULL_TABLE : PUBLIC_TABLE;
  const limit = clampLimit(query.limit);
  const offset = clampOffset(query.offset);
  const sortKey = resolveSortKey(query.sort);
  const ascending = (query.dir ?? "asc") !== "desc";

  if (sortKey === "region") {
    return searchRegionFirst(sb, table, query, { limit, offset, ascending });
  }

  const qb = applyDirectoryFilters(
    sb
      .from(table)
      .select("*", { count: "exact" })
      .order(SORT_COLUMNS[sortKey], { ascending }),
    query,
  );

  const { data, error, count } = await qb.range(offset, offset + limit - 1);
  if (error) throw new Error(`Directory search failed: ${error.message}`);
  return { results: ((data ?? []) as (DirectoryListing | DirectoryListingPublic)[]).map(directoryIdentitySafe), total: count ?? 0 };
}

/**
 * Region-first ordering: US listings (state in US_STATE_CODES) first, then all
 * other listings, alphabetical by name within each group (dir flips the
 * within-group order; region priority stays put). PostgREST can't order by a
 * computed region flag, so the requested page window is mapped across the two
 * segments explicitly — pagination and totals stay exact.
 */
async function searchRegionFirst(
  sb: SupabaseClient,
  table: string,
  query: DirectoryQuery,
  opts: { limit: number; offset: number; ascending: boolean },
): Promise<DirectoryPage<DirectoryListing | DirectoryListingPublic>> {
  const codes = Array.from(US_STATE_CODES);
  const codesList = codes.join(",");
  const countBase = () =>
    applyDirectoryFilters(
      sb.from(table).select("id", { count: "exact", head: true }),
      query,
    );

  const [
    { count: usCount, error: usErr },
    { count: total, error: totalErr },
  ] = await Promise.all([countBase().in("state", codes), countBase()]);
  if (usErr) throw new Error(`Directory search failed: ${usErr.message}`);
  if (totalErr) throw new Error(`Directory search failed: ${totalErr.message}`);
  const usTotal = usCount ?? 0;

  const { limit, offset, ascending } = opts;
  const end = offset + limit;

  // Page window [offset, end) mapped onto the US segment then the rest segment.
  const windows: Array<{ us: boolean; from: number; to: number }> = [];
  if (offset < usTotal)
    windows.push({ us: true, from: offset, to: Math.min(end, usTotal) });
  if (end > usTotal)
    windows.push({
      us: false,
      from: Math.max(offset, usTotal) - usTotal,
      to: end - usTotal,
    });

  const windowRows = await Promise.all(
    windows.map(async (w) => {
      const qb: any = w.us
        ? applyDirectoryFilters(sb.from(table).select("*"), query).in(
            "state",
            codes,
          )
        : applyDirectoryFilters(sb.from(table).select("*"), query).or(
            `state.is.null,state.not.in.(${codesList})`,
          );
      const { data, error } = await qb
        .order("name", { ascending })
        .range(w.from, w.to - 1);
      if (error) throw new Error(`Directory search failed: ${error.message}`);
      return (data ?? []) as (DirectoryListing | DirectoryListingPublic)[];
    }),
  );
  const results = windowRows.flat();

  return { results: results.map(directoryIdentitySafe), total: total ?? 0 };
}

export interface FacetValue {
  value: string;
  count: number;
}

export interface DirectoryFacets {
  categories: FacetValue[];
  states: FacetValue[];
  genres: FacetValue[];
}

/**
 * Facet values + counts for the directory filters. Aggregates over the full
 * dataset server-side (chunked scan of the lightweight columns — the table is
 * well past PostgREST's default page sizes); the route caches the response.
 * Category counts roll up under canonical labels (see CATEGORY_ALIASES).
 */
export async function getDirectoryFacets(
  sb: SupabaseClient,
): Promise<DirectoryFacets> {
  const cats = new Map<string, number>();
  const states = new Map<string, number>();
  const genres = new Map<string, number>();

  // Must not exceed PostgREST's max-rows (1000 on Supabase): a capped page
  // shorter than CHUNK would end the loop after the first 1000 rows.
  const CHUNK = 1000;
  let from = 0;
  for (;;) {
    const { data, error } = await sb
      .from(PUBLIC_TABLE)
      .select("category,state,genre")
      .range(from, from + CHUNK - 1);
    if (error) throw new Error(`Directory facets failed: ${error.message}`);
    const rows = (data ?? []) as {
      category: string;
      state: string | null;
      genre: string[] | null;
    }[];
    for (const r of rows) {
      const label = canonicalCategory(r.category);
      if (label) cats.set(label, (cats.get(label) ?? 0) + 1);
      if (r.state) states.set(r.state, (states.get(r.state) ?? 0) + 1);
      for (const g of r.genre ?? []) genres.set(g, (genres.get(g) ?? 0) + 1);
    }
    if (rows.length < CHUNK) break;
    from += CHUNK;
  }
  const toList = (m: Map<string, number>): FacetValue[] =>
    Array.from(m.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  return { categories: toList(cats), states: toList(states), genres: toList(genres) };
}

const FACETS_TTL_MS = 10 * 60 * 1000;
const PUBLIC_PAGE_TTL_MS = 5 * 60 * 1000;

let facetsCache: { value: DirectoryFacets; expiresAt: number } | null = null;
let facetsInFlight: Promise<DirectoryFacets> | null = null;

const publicPageCache = new Map<
  string,
  { value: DirectoryPage<DirectoryListingPublic>; expiresAt: number }
>();
const publicPageInFlight = new Map<
  string,
  Promise<DirectoryPage<DirectoryListingPublic>>
>();

export function resetDirectoryCachesForTests(): void {
  facetsCache = null;
  facetsInFlight = null;
  publicPageCache.clear();
  publicPageInFlight.clear();
}

/**
 * Cached aggregate facets from `directory_listings_public` (zero contact PII).
 * Deduplicates concurrent cold scans and caches in-process with a 10-minute TTL.
 */
export async function getCachedDirectoryFacets(
  sb: SupabaseClient,
): Promise<DirectoryFacets> {
  if (facetsCache && facetsCache.expiresAt > Date.now()) {
    return facetsCache.value;
  }
  if (facetsInFlight) {
    return facetsInFlight;
  }
  const pending = getDirectoryFacets(sb)
    .then((value) => {
      facetsCache = { value, expiresAt: Date.now() + FACETS_TTL_MS };
      return value;
    })
    .finally(() => {
      facetsInFlight = null;
    });
  facetsInFlight = pending;
  return pending;
}

/**
 * Cached initial browse page strictly from `directory_listings_public` (`authed: false`).
 * Never caches or returns signed-in `directory_listings` contact fields.
 */
export async function getCachedPublicDirectoryPage(
  category: string | undefined,
  sb: SupabaseClient,
): Promise<DirectoryPage<DirectoryListingPublic>> {
  const normalized =
    typeof category === "string" && category.trim() ? category.trim() : "";
  const hit = publicPageCache.get(normalized);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.value;
  }
  const existing = publicPageInFlight.get(normalized);
  if (existing) {
    return existing;
  }
  const pending = (
    searchDirectory(
      sb,
      {
        limit: 24,
        sort: "region",
        dir: "asc",
        ...(normalized ? { category: normalized } : {}),
      },
      { authed: false },
    ) as Promise<DirectoryPage<DirectoryListingPublic>>
  )
    .then((value) => {
      publicPageCache.set(normalized, {
        value,
        expiresAt: Date.now() + PUBLIC_PAGE_TTL_MS,
      });
      return value;
    })
    .finally(() => {
      publicPageInFlight.delete(normalized);
    });
  publicPageInFlight.set(normalized, pending);
  return pending;
}
