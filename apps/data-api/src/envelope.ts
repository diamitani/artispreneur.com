/**
 * The record envelope (plan → "Every record wears the same envelope").
 *
 * Every record the API or MCP server returns carries where it came from,
 * under what license, when it was last checked, and a rule-based
 * confidence score. Nothing here is guessed by a model: each field is
 * derived from columns already stored in Supabase.
 *
 * Contact details (email / phone) are NEVER part of a public record. The
 * public view `directory_listings_public` already drops them; the explicit
 * field allowlist below drops them again, so a schema change upstream can't
 * leak them through this layer.
 */

export type RecordType = "venue" | "contact" | "event" | "opportunity";

/** Raw row shape from `directory_listings_public` (contacts already removed). */
export interface DirectoryRow {
  id: string;
  name: string;
  category: string;
  city: string | null;
  state: string | null;
  genre: string[] | null;
  url: string | null;
  description: string | null;
  verified: boolean | null;
  source: string | null;
  verification_status: string | null;
  last_verified_at: string | null;
  created_at?: string | null;
  // Anything else the store hands back is ignored by toDirectoryRecord.
  [extra: string]: unknown;
}

export interface Envelope<T> {
  id: string;
  type: RecordType;
  data: T;
  source: { name: string | null; url: string | null };
  license: string;
  verification: {
    status: string;
    curator_verified: boolean;
    last_checked_at: string | null;
    stale: boolean;
  };
  /** 0–1, from the rules in `confidenceFor`. Under 0.7 = needs human review. */
  confidence: number;
}

export interface DirectoryPublicData {
  name: string;
  category: string;
  city: string | null;
  state: string | null;
  genres: string[];
  website: string | null;
  description: string | null;
}

/** Directory rows are Artispreneur's own data; only public fields are served. */
export const DIRECTORY_LICENSE = "artispreneur-directory: public fields only; contact details require a member key";

export const STALE_AFTER_DAYS = 90;
export const REVIEW_THRESHOLD = 0.7;

const DAY_MS = 86_400_000;

const EMAIL_G = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
/** Phone-shaped runs: optional +, then 10–15 digits with common separators. */
const PHONE_G = /\+?\(?\d[\d\s().-]{8,18}\d/g;
export const REDACTED = "[contact hidden: member key required]";

/** Free text (descriptions, summaries) can carry an email or phone even when
 * the contact columns are removed. Public records replace them. */
export function redactContacts(text: string | null | undefined): string | null {
  if (text == null) return null;
  return text.replace(EMAIL_G, REDACTED).replace(PHONE_G, (m) => (m.replace(/\D/g, "").length >= 10 ? REDACTED : m));
}

export function isStale(lastCheckedAt: string | null, now: Date = new Date()): boolean {
  if (!lastCheckedAt) return true;
  const t = Date.parse(lastCheckedAt);
  if (Number.isNaN(t)) return true;
  return now.getTime() - t > STALE_AFTER_DAYS * DAY_MS;
}

/**
 * Rule-based confidence, documented so anyone can re-derive it:
 *   machine status valid → 0.8 · unchecked → 0.5 · invalid/bounced → 0.2
 *   + 0.15 when a curator marked it verified
 *   − 0.1 when not re-checked in 90 days (the "freshness band")
 * Clamped to [0, 1] and rounded to 2 decimals.
 */
export function confidenceFor(row: Pick<DirectoryRow, "verification_status" | "verified" | "last_verified_at">, now: Date = new Date()): number {
  const status = row.verification_status ?? "unchecked";
  let score = status === "valid" ? 0.8 : status === "invalid" || status === "bounced" ? 0.2 : 0.5;
  if (row.verified) score += 0.15;
  if (isStale(row.last_verified_at, now)) score -= 0.1;
  return Math.round(Math.min(1, Math.max(0, score)) * 100) / 100;
}

export function recordTypeForCategory(category: string): RecordType {
  return category.trim().toLowerCase() === "venues" ? "venue" : "contact";
}

/** Build the public record. Only allowlisted fields are copied. */
export function toDirectoryRecord(row: DirectoryRow, now: Date = new Date()): Envelope<DirectoryPublicData> {
  return {
    id: row.id,
    type: recordTypeForCategory(row.category),
    data: {
      name: row.name,
      category: row.category,
      city: row.city ?? null,
      state: row.state ?? null,
      genres: Array.isArray(row.genre) ? row.genre : [],
      website: row.url ?? null,
      description: redactContacts(row.description),
    },
    source: { name: row.source ?? null, url: null },
    license: DIRECTORY_LICENSE,
    verification: {
      status: row.verification_status ?? "unchecked",
      curator_verified: Boolean(row.verified),
      last_checked_at: row.last_verified_at ?? null,
      stale: isStale(row.last_verified_at, now),
    },
    confidence: confidenceFor(row, now),
  };
}

/** Spine rows for events/opportunities already store the envelope columns. */
export interface SpineRow {
  id: string;
  title: string;
  summary: string | null;
  city: string | null;
  state: string | null;
  genres: string[] | null;
  starts_at?: string | null;
  ends_at?: string | null;
  deadline?: string | null;
  opportunity_type?: string | null;
  link_url: string;
  source_name: string;
  source_url: string | null;
  license: string;
  last_checked_at: string | null;
  confidence: number;
  [extra: string]: unknown;
}

export function toSpineRecord(type: "event" | "opportunity", row: SpineRow, now: Date = new Date()) {
  const data =
    type === "event"
      ? { title: row.title, summary: redactContacts(row.summary), city: row.city, state: row.state, genres: row.genres ?? [], starts_at: row.starts_at ?? null, ends_at: row.ends_at ?? null, link: row.link_url }
      : { title: row.title, summary: redactContacts(row.summary), city: row.city, state: row.state, genres: row.genres ?? [], opportunity_type: row.opportunity_type ?? null, deadline: row.deadline ?? null, link: row.link_url };
  return {
    id: row.id,
    type,
    data,
    source: { name: row.source_name, url: row.source_url },
    license: row.license,
    verification: {
      status: isStale(row.last_checked_at, now) ? "stale" : "checked",
      curator_verified: false,
      last_checked_at: row.last_checked_at,
      stale: isStale(row.last_checked_at, now),
    },
    confidence: Math.round(Math.min(1, Math.max(0, Number(row.confidence) || 0)) * 100) / 100,
  };
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
/** Last-line defence used by tests and by the REST layer in dev: true when a
 * serialized payload contains anything shaped like an email address. */
export function containsEmail(payload: unknown): boolean {
  return EMAIL.test(JSON.stringify(payload));
}
