/**
 * The "spine" store: how the Worker reads and writes Supabase.
 *
 * It speaks PostgREST (Supabase's built-in REST API) with plain fetch, so it
 * runs on the Workers free plan with no extra service. Public reads use the
 * ANON key against `directory_listings_public`, a view that has no email or
 * phone columns, so the database itself refuses to hand out contact details.
 * The service-role key is used for exactly one thing: inserting a row into
 * `data_issues` when someone reports wrong data.
 */
import type { DirectoryRow, SpineRow } from "./envelope";

export interface DirectoryQuery {
  q?: string;
  /** Raw DB category values to include (e.g. ["Venues"]). */
  categories?: string[];
  /** Raw DB category values to exclude (contacts = everything but venues). */
  excludeCategories?: string[];
  city?: string;
  state?: string;
  genre?: string;
  limit: number;
  offset: number;
}

export interface SpineQuery {
  q?: string;
  city?: string;
  state?: string;
  genre?: string;
  /** Events: only those starting on/after this ISO date. */
  from?: string;
  /** Events: only those starting on/before this ISO date. */
  to?: string;
  /** Opportunities: grant | showcase | festival | sync | residency | job. */
  type?: string;
  limit: number;
  offset: number;
}

export interface Page<T> {
  rows: T[];
  total: number | null;
  /** Set when the dataset is not live yet (table not migrated). */
  unavailable?: string;
}

export interface IssueInput {
  record_id: string | null;
  record_type: string | null;
  kind: "wrong_data" | "bad_output" | "opt_out" | "other";
  message: string;
  reporter_contact: string | null;
  client: string;
}

export interface SpineStore {
  searchDirectory(q: DirectoryQuery): Promise<Page<DirectoryRow>>;
  getDirectoryRow(id: string): Promise<DirectoryRow | null>;
  listEvents(q: SpineQuery): Promise<Page<SpineRow>>;
  listOpportunities(q: SpineQuery): Promise<Page<SpineRow>>;
  insertIssue(issue: IssueInput): Promise<{ id: string }>;
}

export class StoreNotConfiguredError extends Error {
  constructor(what: string) {
    super(`${what} is not configured on this Worker`);
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: string) => UUID.test(v);

/** PostgREST filter values: strip characters that change filter grammar. */
export function safeTerm(v: string): string {
  return v.replace(/[,()*:%\\"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

/** Directory columns we ever select — never `*`, never contacts. */
export const DIRECTORY_SELECT =
  "id,name,category,city,state,genre,url,description,verified,source,verification_status,last_verified_at,created_at";
const SPINE_SELECT =
  "id,title,summary,city,state,genres,link_url,source_name,source_url,license,last_checked_at,confidence";

export function buildDirectoryParams(q: DirectoryQuery): URLSearchParams {
  const p = new URLSearchParams();
  p.set("select", DIRECTORY_SELECT);
  const term = q.q ? safeTerm(q.q) : "";
  if (term) p.set("or", `(name.ilike.*${term}*,description.ilike.*${term}*)`);
  if (q.categories?.length) p.set("category", `in.(${q.categories.map((c) => `"${safeTerm(c)}"`).join(",")})`);
  if (q.excludeCategories?.length) p.append("category", `not.in.(${q.excludeCategories.map((c) => `"${safeTerm(c)}"`).join(",")})`);
  if (q.city) p.set("city", `ilike.${safeTerm(q.city)}`);
  if (q.state) p.set("state", `ilike.${safeTerm(q.state)}`);
  if (q.genre) p.set("genre", `cs.{${safeTerm(q.genre)}}`);
  p.set("order", "verified.desc,name.asc");
  p.set("limit", String(q.limit));
  p.set("offset", String(q.offset));
  return p;
}

function buildSpineParams(q: SpineQuery, kind: "event" | "opportunity"): URLSearchParams {
  const p = new URLSearchParams();
  p.set("select", kind === "event" ? `${SPINE_SELECT},starts_at,ends_at` : `${SPINE_SELECT},deadline,opportunity_type`);
  const term = q.q ? safeTerm(q.q) : "";
  if (term) p.set("or", `(title.ilike.*${term}*,summary.ilike.*${term}*)`);
  if (q.city) p.set("city", `ilike.${safeTerm(q.city)}`);
  if (q.state) p.set("state", `ilike.${safeTerm(q.state)}`);
  if (q.genre) p.set("genres", `cs.{${safeTerm(q.genre)}}`);
  if (kind === "event") {
    p.set("starts_at", `gte.${q.from ?? new Date().toISOString().slice(0, 10)}`);
    if (q.to) p.append("starts_at", `lte.${q.to}`);
    p.set("order", "starts_at.asc");
  } else {
    // Only open calls: no deadline, or a deadline today or later.
    p.set("or", term
      ? `(and(or(title.ilike.*${term}*,summary.ilike.*${term}*),or(deadline.is.null,deadline.gte.${new Date().toISOString().slice(0, 10)})))`
      : `(deadline.is.null,deadline.gte.${new Date().toISOString().slice(0, 10)})`);
    if (q.type) p.set("opportunity_type", `eq.${safeTerm(q.type)}`);
    p.set("order", "deadline.asc.nullslast");
  }
  p.set("limit", String(q.limit));
  p.set("offset", String(q.offset));
  return p;
}

/** Total from PostgREST's Content-Range header ("0-19/1234"). */
export function totalFromContentRange(header: string | null): number | null {
  const m = header?.match(/\/(\d+)$/);
  return m ? Number(m[1]) : null;
}

export class PostgrestStore implements SpineStore {
  constructor(
    private readonly url: string | undefined,
    private readonly anonKey: string | undefined,
    private readonly serviceKey: string | undefined,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  private async read<T>(table: string, params: URLSearchParams): Promise<Page<T>> {
    if (!this.url || !this.anonKey) throw new StoreNotConfiguredError("Supabase (SUPABASE_URL / SUPABASE_ANON_KEY)");
    const res = await this.fetchImpl(`${this.url.replace(/\/$/, "")}/rest/v1/${table}?${params}`, {
      headers: {
        apikey: this.anonKey,
        Authorization: `Bearer ${this.anonKey}`,
        Accept: "application/json",
        Prefer: "count=estimated",
      },
    });
    if (!res.ok) {
      const body = await res.text();
      // PGRST205 / 42P01: the table isn't there yet (migration not applied).
      if (res.status === 404 || /PGRST205|42P01/.test(body)) return { rows: [], total: 0, unavailable: `${table} is not live yet` };
      throw new Error(`supabase_read_failed:${res.status}`);
    }
    return { rows: (await res.json()) as T[], total: totalFromContentRange(res.headers.get("content-range")) };
  }

  searchDirectory(q: DirectoryQuery) {
    return this.read<DirectoryRow>("directory_listings_public", buildDirectoryParams(q));
  }

  async getDirectoryRow(id: string) {
    if (!isUuid(id)) return null;
    const p = new URLSearchParams({ select: DIRECTORY_SELECT, id: `eq.${id}`, limit: "1" });
    const page = await this.read<DirectoryRow>("directory_listings_public", p);
    return page.rows[0] ?? null;
  }

  listEvents(q: SpineQuery) {
    return this.read<SpineRow>("spine_events_public", buildSpineParams(q, "event"));
  }

  listOpportunities(q: SpineQuery) {
    return this.read<SpineRow>("spine_opportunities_public", buildSpineParams(q, "opportunity"));
  }

  async insertIssue(issue: IssueInput) {
    if (!this.url || !this.serviceKey) throw new StoreNotConfiguredError("Issue intake (SUPABASE_SERVICE_ROLE_KEY)");
    const res = await this.fetchImpl(`${this.url.replace(/\/$/, "")}/rest/v1/data_issues`, {
      method: "POST",
      headers: {
        apikey: this.serviceKey,
        Authorization: `Bearer ${this.serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(issue),
    });
    if (!res.ok) throw new Error(`issue_insert_failed:${res.status}`);
    const [row] = (await res.json()) as { id: string }[];
    return { id: row.id };
  }
}
