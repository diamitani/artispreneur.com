/**
 * Directory data layer — real Supabase queries (Patrick's access tiers).
 *
 * - Anonymous: `directory_listings_public` (14 columns, NO contact_email /
 *   contact_phone — enforced by the view, not by trust).
 * - Signed-in: `directory_listings` (contacts visible).
 *
 * All queries run server-side with the service-role client; callers pass
 * `authed` and this module picks the source. Full-text-ish search, facets,
 * sorting, and pagination included.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DirectoryListing, DirectoryListingPublic } from "./db";

export const PUBLIC_TABLE = "directory_listings_public";
export const FULL_TABLE = "directory_listings";

export type DirectorySortKey = "name" | "category" | "city" | "created_at";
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

const SORT_COLUMNS: Record<DirectorySortKey, string> = {
  name: "name",
  category: "category",
  city: "city",
  created_at: "created_at",
};

/** Strip PostgREST `or=` metacharacters so user search text can't break the query. */
export function sanitizeSearch(q: string): string {
  return q.replace(/[,()]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
}

export function clampLimit(limit: number | undefined, max = 100): number {
  const n = Number.isFinite(limit) ? (limit as number) : 25;
  return Math.min(Math.max(Math.floor(n) || 25, 1), max);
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
  const offset = Math.max(query.offset ?? 0, 0);
  const sortKey: DirectorySortKey =
    query.sort && SORT_COLUMNS[query.sort] ? query.sort : "name";
  const ascending = (query.dir ?? "asc") !== "desc";

  let qb = sb
    .from(table)
    .select("*", { count: "exact" })
    .order(SORT_COLUMNS[sortKey], { ascending });

  if (query.category) qb = qb.eq("category", query.category);
  if (query.state) qb = qb.eq("state", query.state);
  if (query.genre) qb = qb.contains("genre", [query.genre]);
  if (query.verified !== undefined) qb = qb.eq("verified", query.verified);
  if (query.verification_status)
    qb = qb.eq("verification_status", query.verification_status);

  const q = query.q ? sanitizeSearch(query.q) : "";
  if (q) {
    // PostgREST or=: match across the human-readable fields. The `*` wildcards
    // make it a contains search; metacharacters were stripped above.
    const pattern = `*${q}*`;
    qb = qb.or(
      `name.ilike.${pattern},city.ilike.${pattern},description.ilike.${pattern},url.ilike.${pattern}`,
    );
  }

  const { data, error, count } = await qb.range(offset, offset + limit - 1);
  if (error) throw new Error(`Directory search failed: ${error.message}`);
  return { results: (data ?? []) as (DirectoryListing | DirectoryListingPublic)[], total: count ?? 0 };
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
 * dataset server-side (single scan of the lightweight columns); the route
 * caches the response.
 */
export async function getDirectoryFacets(
  sb: SupabaseClient,
): Promise<DirectoryFacets> {
  const { data, error } = await sb
    .from(PUBLIC_TABLE)
    .select("category,state,genre")
    .limit(50000);
  if (error) throw new Error(`Directory facets failed: ${error.message}`);

  const cats = new Map<string, number>();
  const states = new Map<string, number>();
  const genres = new Map<string, number>();
  for (const row of data ?? []) {
    const r = row as { category: string; state: string | null; genre: string[] | null };
    if (r.category) cats.set(r.category, (cats.get(r.category) ?? 0) + 1);
    if (r.state) states.set(r.state, (states.get(r.state) ?? 0) + 1);
    for (const g of r.genre ?? []) genres.set(g, (genres.get(g) ?? 0) + 1);
  }
  const toList = (m: Map<string, number>): FacetValue[] =>
    Array.from(m.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  return { categories: toList(cats), states: toList(states), genres: toList(genres) };
}
