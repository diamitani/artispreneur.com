/**
 * WS12 campaign attribution — PURE CORE (client-safe).
 *
 * Everything in this module is pure or browser-guarded: no server
 * imports, no dynamic imports of server modules, so client components
 * (components/attribution/AttributionCapture.tsx) may import it
 * directly. The storage helper (persistSignupAttribution) lives in
 * lib/attribution.ts, which re-exports this module for server callers.
 * Split out at coordinator integration after the WS6 Testing Agent
 * caught the original single module pulling lib/supabase/server.ts
 * into the client bundle and breaking `next build`.
 */

/* ------------------------------------------------------------------ */
/* Fixed campaign set (spec 1.1)                                       */
/* ------------------------------------------------------------------ */

export const CAMPAIGN_IDS = [
  "c1_recover",
  "c2_contracts",
  "c3_epk",
  "c4_worth",
  "c5_label_os",
  "c6_directory",
  "c7_daily_news",
  "c8_free_ai_key",
  "c9_academy",
  "c10_points_referral",
  "c11_llc_ein",
  "c12_mission_20k",
  "60day_followers",
] as const;

export type CampaignId = (typeof CAMPAIGN_IDS)[number];

export function isValidCampaign(value: unknown): value is CampaignId {
  return typeof value === "string" && (CAMPAIGN_IDS as readonly string[]).includes(value);
}

/* ------------------------------------------------------------------ */
/* Canonical funnel spine (spec 1.2)                                   */
/* ------------------------------------------------------------------ */

export const FUNNEL_EVENT_TYPES = [
  "landing_view",
  "signup_started",
  "signup_completed",
  "activation_completed",
  "pricing_viewed",
  "checkout_started",
  "paid_subscribed",
  "refund",
  "day30_retained",
] as const;

export type FunnelEventType = (typeof FUNNEL_EVENT_TYPES)[number];

export function isFunnelEventType(value: unknown): value is FunnelEventType {
  return typeof value === "string" && (FUNNEL_EVENT_TYPES as readonly string[]).includes(value);
}

/**
 * Meta keys this module owns. The /api/events sanitizer gives these
 * priority over generic meta so a funnel event can always carry its
 * full attribution set alongside feature meta.
 */
export const ATTRIBUTION_META_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "landing_page",
  "session_id",
  "artist_subtype",
  "referrer_user_id",
  "referral_link_id",
  "amount_paid_cents",
  "signer_anon_id",
] as const;

/* ------------------------------------------------------------------ */
/* Cookie + window constants                                           */
/* ------------------------------------------------------------------ */

/** First-touch attribution cookie. Distinct from WS4b's ap_ref. */
export const ATTRIBUTION_COOKIE_NAME = "ap_attr";
export const ATTRIBUTION_WINDOW_DAYS = 30;
export const ATTRIBUTION_COOKIE_MAX_AGE_SECONDS = ATTRIBUTION_WINDOW_DAYS * 24 * 60 * 60;

export const SESSION_STORAGE_KEY = "ap-session-id";

/* ------------------------------------------------------------------ */
/* Sanitization                                                        */
/* ------------------------------------------------------------------ */

const EMAIL_VALUE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_VALUE = /(?:\+?\d[\s().-]*){7,}\d/;

/**
 * Sanitize one UTM field value: trim, lowercase, fold anything outside
 * [a-z0-9_.-] to "_", cap length. Email-shaped or phone-shaped values
 * are PII-shaped and dropped entirely (null), never truncated into
 * storage. Non-strings and empties are null.
 */
export function sanitizeUtmValue(value: unknown, maxLen = 40): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (EMAIL_VALUE.test(trimmed) || PHONE_VALUE.test(trimmed)) return null;
  const folded = trimmed
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, maxLen);
  return folded || null;
}

/** Landing page is a path only: no query, no hash, no external URL. */
export function sanitizeLandingPage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let v = value.trim();
  if (!v) return null;
  if (v.startsWith("http://") || v.startsWith("https://")) {
    try {
      v = new URL(v).pathname;
    } catch {
      return null;
    }
  }
  v = v.split(/[?#]/)[0];
  if (!v.startsWith("/") || v.startsWith("//")) return null;
  if (EMAIL_VALUE.test(v)) return null;
  return v.slice(0, 200) || null;
}

/* ------------------------------------------------------------------ */
/* Parsing                                                             */
/* ------------------------------------------------------------------ */

export interface Attribution {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: CampaignId | null;
  utm_content: string | null;
  utm_term: string | null;
  landing_page: string | null;
}

export interface StoredAttribution extends Attribution {
  /** ISO timestamp of the first touch that opened the current window. */
  capturedAt: string;
}

function paramsToRecord(input: URLSearchParams | URL | string): Record<string, string> {
  const out: Record<string, string> = {};
  let params: URLSearchParams | null = null;
  if (input instanceof URLSearchParams) {
    params = input;
  } else if (input instanceof URL) {
    params = input.searchParams;
  } else if (typeof input === "string") {
    const s = input.trim();
    try {
      params = s.includes("://") ? new URL(s).searchParams : new URLSearchParams(s.startsWith("?") ? s.slice(1) : s);
    } catch {
      params = null;
    }
  }
  if (!params) return out;
  params.forEach((v, k) => {
    out[k.toLowerCase()] = v;
  });
  return out;
}

function landingPageFromInput(input: URLSearchParams | URL | string, override?: string): string | null {
  if (override !== undefined) return sanitizeLandingPage(override);
  if (input instanceof URL) return sanitizeLandingPage(input.pathname);
  if (typeof input === "string" && input.includes("://")) {
    try {
      return sanitizeLandingPage(new URL(input).pathname);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Parse + validate attribution from a URL, URLSearchParams, or query
 * string. Returns null when the input carries no UTM parameters at all
 * (nothing to attribute). An unknown utm_campaign is dropped to null
 * while the remaining fields are kept; it is never stored as-is.
 */
export function parseAttribution(
  input: URLSearchParams | URL | string | null | undefined,
  opts: { landingPage?: string } = {},
): Attribution | null {
  if (input === null || input === undefined) return null;
  const rec = paramsToRecord(input);
  const hasUtm = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].some((k) => rec[k] !== undefined);
  if (!hasUtm) return null;
  const rawCampaign = typeof rec.utm_campaign === "string" ? rec.utm_campaign.trim().toLowerCase() : "";
  return {
    utm_source: sanitizeUtmValue(rec.utm_source, 40),
    utm_medium: sanitizeUtmValue(rec.utm_medium, 40),
    utm_campaign: isValidCampaign(rawCampaign) ? rawCampaign : null,
    utm_content: sanitizeUtmValue(rec.utm_content, 60),
    utm_term: sanitizeUtmValue(rec.utm_term, 60),
    landing_page: landingPageFromInput(input, opts.landingPage),
  };
}

/* ------------------------------------------------------------------ */
/* First touch (30 day window, never overwritten inside it)            */
/* ------------------------------------------------------------------ */

export interface FirstTouchResult {
  attribution: StoredAttribution | null;
  /** True when the incoming touch opened a new window. */
  isNewTouch: boolean;
  /** True when a stored touch existed but its window had expired. */
  expired: boolean;
}

const WINDOW_MS = ATTRIBUTION_WINDOW_DAYS * 24 * 60 * 60 * 1000;

export function isWithinAttributionWindow(stored: StoredAttribution, now: Date): boolean {
  const t = Date.parse(stored.capturedAt);
  if (!Number.isFinite(t)) return false;
  const age = now.getTime() - t;
  return age >= 0 && age <= WINDOW_MS;
}

/**
 * Pure first-touch resolution given the stored touch, an incoming
 * touch, and now. Inside the window the stored touch wins unchanged;
 * with no stored touch (or an expired one) the incoming touch wins and
 * opens a new window stamped at now.
 */
export function resolveFirstTouch(
  stored: StoredAttribution | null | undefined,
  incoming: Attribution | null | undefined,
  now: Date,
): FirstTouchResult {
  const validStored = stored && typeof stored.capturedAt === "string" ? stored : null;
  if (validStored && isWithinAttributionWindow(validStored, now)) {
    return { attribution: validStored, isNewTouch: false, expired: false };
  }
  if (incoming) {
    return {
      attribution: { ...incoming, capturedAt: now.toISOString() },
      isNewTouch: true,
      expired: Boolean(validStored),
    };
  }
  return { attribution: null, isNewTouch: false, expired: Boolean(validStored) };
}

/* ------------------------------------------------------------------ */
/* Cookie serialization (first-touch payload)                          */
/* ------------------------------------------------------------------ */

/** Serialize a stored touch for the ap_attr cookie value. */
export function serializeAttributionCookie(stored: StoredAttribution): string {
  return encodeURIComponent(JSON.stringify(stored));
}

/** Parse an ap_attr cookie value (encoded or raw JSON). Junk is null. */
export function parseAttributionCookie(raw: string | null | undefined): StoredAttribution | null {
  if (!raw || typeof raw !== "string") return null;
  let text = raw;
  try {
    text = decodeURIComponent(raw);
  } catch {
    /* raw JSON is also acceptable */
  }
  try {
    const obj = JSON.parse(text) as Record<string, unknown>;
    if (!obj || typeof obj !== "object") return null;
    if (typeof obj.capturedAt !== "string" || !Number.isFinite(Date.parse(obj.capturedAt))) return null;
    const rawCampaign = typeof obj.utm_campaign === "string" ? obj.utm_campaign : "";
    const attribution: StoredAttribution = {
      utm_source: sanitizeUtmValue(obj.utm_source, 40),
      utm_medium: sanitizeUtmValue(obj.utm_medium, 40),
      utm_campaign: isValidCampaign(rawCampaign) ? rawCampaign : null,
      utm_content: sanitizeUtmValue(obj.utm_content, 60),
      utm_term: sanitizeUtmValue(obj.utm_term, 60),
      landing_page: sanitizeLandingPage(obj.landing_page),
      capturedAt: obj.capturedAt,
    };
    // A cookie with no surviving attribution fields carries nothing.
    if (!attribution.utm_source && !attribution.utm_medium && !attribution.utm_campaign && !attribution.utm_content) {
      return null;
    }
    return attribution;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Session id                                                          */
/* ------------------------------------------------------------------ */

export function generateSessionId(): string {
  try {
    const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
    if (c?.randomUUID) return c.randomUUID().replace(/-/g, "").slice(0, 32);
  } catch {
    /* fall through */
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Reuse the stored session id, or generate + store a fresh one. */
export function getOrCreateSessionId(store: KeyValueStore): string {
  try {
    const existing = store.getItem(SESSION_STORAGE_KEY);
    if (existing) return existing.slice(0, 64);
    const id = generateSessionId();
    store.setItem(SESSION_STORAGE_KEY, id);
    return id;
  } catch {
    return generateSessionId();
  }
}

/* ------------------------------------------------------------------ */
/* Event meta (shared by the /api/events server sanitizer and client)  */
/* ------------------------------------------------------------------ */

export type EventMeta = Record<string, string | number | boolean>;

const PII_KEY = /email|ssn|password|token|key|phone|address/i;
const MAX_META_KEYS = 16; // 10 generic (WS3) + the attribution set

function sanitizeAttributionKey(key: string, value: unknown): string | number | boolean | undefined {
  switch (key) {
    case "utm_campaign":
      return isValidCampaign(value) ? value : undefined;
    case "utm_source":
    case "utm_medium":
      return sanitizeUtmValue(value, 40) ?? undefined;
    case "utm_content":
    case "utm_term":
      return sanitizeUtmValue(value, 60) ?? undefined;
    case "landing_page":
      return sanitizeLandingPage(value) ?? undefined;
    case "session_id":
    case "referrer_user_id":
    case "referral_link_id":
    case "signer_anon_id":
      return typeof value === "string" && value && !EMAIL_VALUE.test(value) ? value.slice(0, 64) : undefined;
    case "artist_subtype":
      return isKnownArtistSubtype(value) ? value : undefined;
    case "amount_paid_cents":
      return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : undefined;
    default:
      return undefined;
  }
}

/**
 * The attribution-aware meta sanitizer. It mirrors the WS3 rules in
 * lib/activation/events.ts (PII-shaped keys dropped, email-shaped values
 * dropped, flat scalars only) and extends them append-only:
 * attribution keys are validated (campaign whitelist, subtype set,
 * non-negative cents) and given priority so a funnel event never loses
 * its attribution set to the generic key cap.
 */
export function sanitizeAttributionMeta(raw: unknown): EventMeta {
  const out: EventMeta = {};
  if (!raw || typeof raw !== "object") return out;
  const entries = Object.entries(raw as Record<string, unknown>);
  const owned = new Set<string>(ATTRIBUTION_META_KEYS as readonly string[]);
  // Attribution keys first, so they always survive the cap.
  for (const [k, v] of entries) {
    if (!owned.has(k)) continue;
    const clean = sanitizeAttributionKey(k, v);
    if (clean !== undefined) out[k] = clean;
  }
  for (const [k, v] of entries) {
    if (owned.has(k)) continue;
    if (Object.keys(out).length >= MAX_META_KEYS) break;
    if (PII_KEY.test(k)) continue;
    if (typeof v === "string") {
      if (EMAIL_VALUE.test(v)) continue;
      out[k.slice(0, 40)] = v.slice(0, 120);
    } else if (typeof v === "number" || typeof v === "boolean") {
      out[k.slice(0, 40)] = v;
    }
  }
  return out;
}

/** Merge an attribution set + session id into event meta (spec 1.2 keys). */
export function withAttributionMeta(
  base: Record<string, unknown> | undefined,
  attribution: Attribution | StoredAttribution | null | undefined,
  sessionId: string | null | undefined,
  landingPageOverride?: string | null,
): EventMeta {
  const merged: Record<string, unknown> = { ...(base ?? {}) };
  if (attribution) {
    if (attribution.utm_source) merged.utm_source = attribution.utm_source;
    if (attribution.utm_medium) merged.utm_medium = attribution.utm_medium;
    if (attribution.utm_campaign) merged.utm_campaign = attribution.utm_campaign;
    if (attribution.utm_content) merged.utm_content = attribution.utm_content;
    if (attribution.utm_term) merged.utm_term = attribution.utm_term;
    const lp = landingPageOverride !== undefined ? landingPageOverride : attribution.landing_page;
    if (lp) merged.landing_page = lp;
  } else if (landingPageOverride) {
    merged.landing_page = landingPageOverride;
  }
  if (sessionId) merged.session_id = sessionId;
  return sanitizeAttributionMeta(merged);
}

/** Meta for a referral credit event (C10): 20 percent is computed by WS4b on amount actually paid; this only shapes the fields. */
export function buildReferralCreditEventMeta(params: {
  referrerUserId: string;
  referredUserId?: string | null;
  referralLinkId?: string | null;
  amountPaidCents: number;
  attribution?: Attribution | StoredAttribution | null;
  sessionId?: string | null;
}): EventMeta {
  const base: Record<string, unknown> = {
    referrer_user_id: params.referrerUserId,
    amount_paid_cents: params.amountPaidCents,
  };
  if (params.referralLinkId) base.referral_link_id = params.referralLinkId;
  return withAttributionMeta(base, params.attribution, params.sessionId ?? null);
}

/**
 * Signer-side meta (C2). SEPARATE anonymous signer id concept: the
 * signer is not the sender, may have no account, and their events must
 * never join the sender funnel. The returned meta carries only
 * signer_anon_id plus sanitized feature meta; session_id and every
 * entry/UTM join key are stripped even if the caller passed them.
 * Documentation-level seam only: no signer system is built here.
 */
export function buildSignerEventMeta(
  signerAnonId: string,
  meta: Record<string, unknown> = {},
): EventMeta {
  const stripped: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if ((ATTRIBUTION_META_KEYS as readonly string[]).includes(k)) continue;
    stripped[k] = v;
  }
  const clean = sanitizeAttributionMeta(stripped);
  if (typeof signerAnonId === "string" && signerAnonId && !EMAIL_VALUE.test(signerAnonId)) {
    clean.signer_anon_id = signerAnonId.slice(0, 64);
  }
  return clean;
}

/* ------------------------------------------------------------------ */
/* Signup entry fields (spec 1.2 join keys)                            */
/* ------------------------------------------------------------------ */

/**
 * The signup-time artist subtype snapshot. Values mirror
 * lib/spine/type-registry.ts MUSIC_SUBTYPES (kept local so this module
 * stays dependency-free and client-safe).
 */
export const KNOWN_ARTIST_SUBTYPES = [
  "recording_artist",
  "dj",
  "producer",
  "performing_artist",
  "session_artist",
  "songwriter",
] as const;

export function isKnownArtistSubtype(value: unknown): value is string {
  return typeof value === "string" && (KNOWN_ARTIST_SUBTYPES as readonly string[]).includes(value);
}

/**
 * Primary subtype from a profile-shaped row, reading the type fields
 * that exist today: profiles.music_subtypes (039, ordered, first is
 * primary), a camelCase musicSubtypes mirror, a singular artist_subtype
 * / primarySubtype. Unknown values and absent fields are null.
 */
export function artistSubtypeFromProfileRow(row: Record<string, unknown> | null | undefined): string | null {
  if (!row || typeof row !== "object") return null;
  const list = Array.isArray(row.music_subtypes)
    ? row.music_subtypes
    : Array.isArray(row.musicSubtypes)
      ? row.musicSubtypes
      : null;
  if (list) {
    for (const v of list) if (isKnownArtistSubtype(v)) return v;
  }
  if (isKnownArtistSubtype(row.artist_subtype)) return row.artist_subtype;
  if (isKnownArtistSubtype(row.primarySubtype)) return row.primarySubtype as string;
  return null;
}

export interface EntryFields {
  entry_campaign: CampaignId | null;
  entry_source: string | null;
  entry_medium: string | null;
  entry_content: string | null;
  entry_landing_page: string | null;
  /** Signup-time snapshot of the spec's artist_subtype, stored as entry_artist_subtype. */
  entry_artist_subtype: string | null;
  entry_captured_at: string | null;
}

/**
 * Pure mapping from a signup payload (first-touch attribution + the
 * profile row + the WS4b referrer, when any) to the entry_* columns
 * migration 040 adds. Referrer fields are NOT part of EntryFields: they
 * already live on profiles via 034 (referred_by_user_id, referral_code)
 * and on the referrals table; duplicating them here would fork WS4b.
 */
export function buildEntryFields(
  attribution: Attribution | StoredAttribution | null | undefined,
  profileRow?: Record<string, unknown> | null,
): EntryFields {
  return {
    entry_campaign: attribution?.utm_campaign ?? null,
    entry_source: attribution?.utm_source ?? null,
    entry_medium: attribution?.utm_medium ?? null,
    entry_content: attribution?.utm_content ?? null,
    entry_landing_page: attribution?.landing_page ?? null,
    entry_artist_subtype: artistSubtypeFromProfileRow(profileRow),
    entry_captured_at:
      attribution && "capturedAt" in attribution && typeof attribution.capturedAt === "string"
        ? attribution.capturedAt
        : null,
  };
}

/** Meta carried on the signup_completed event itself (spec 1.2 + C10 seam). */
export function buildSignupCompletedMeta(params: {
  attribution: Attribution | StoredAttribution | null | undefined;
  sessionId?: string | null;
  profileRow?: Record<string, unknown> | null;
  referrerUserId?: string | null;
  referralLinkId?: string | null;
}): EventMeta {
  const base: Record<string, unknown> = {};
  const subtype = artistSubtypeFromProfileRow(params.profileRow);
  if (subtype) base.artist_subtype = subtype;
  if (params.referrerUserId) base.referrer_user_id = params.referrerUserId;
  if (params.referralLinkId) base.referral_link_id = params.referralLinkId;
  return withAttributionMeta(base, params.attribution, params.sessionId ?? null);
}

/* ------------------------------------------------------------------ */
/* Browser capture (client helpers; guarded, never throw)              */
/* ------------------------------------------------------------------ */

function readCookieValue(name: string): string | null {
  try {
    if (typeof document === "undefined") return null;
    for (const part of document.cookie.split(";")) {
      const [k, ...rest] = part.trim().split("=");
      if (k === name) return rest.join("=") || null;
    }
    return null;
  } catch {
    return null;
  }
}

function writeAttributionCookie(stored: StoredAttribution): void {
  try {
    if (typeof document === "undefined") return;
    document.cookie = `${ATTRIBUTION_COOKIE_NAME}=${serializeAttributionCookie(stored)}; Max-Age=${ATTRIBUTION_COOKIE_MAX_AGE_SECONDS}; Path=/; SameSite=Lax`;
  } catch {
    /* private mode: attribution lives in events only */
  }
}

function browserSessionId(): string {
  try {
    if (typeof sessionStorage !== "undefined") return getOrCreateSessionId(sessionStorage);
  } catch {
    /* fall through */
  }
  return generateSessionId();
}

/** Fire-and-forget funnel event through the existing /api/events client path. */
export function emitAttributionEvent(
  type: FunnelEventType,
  attribution: Attribution | StoredAttribution | null,
  sessionId: string,
  extraMeta: Record<string, unknown> = {},
  landingPage?: string | null,
): void {
  try {
    if (typeof fetch !== "function") return;
    const page = landingPage ?? (typeof window !== "undefined" ? window.location.pathname : "");
    const payload = {
      type,
      page: (page ?? "").slice(0, 200),
      anonId: sessionId.slice(0, 64),
      meta: withAttributionMeta(extraMeta, attribution, sessionId, page),
    };
    void fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* analytics never breaks the page */
  }
}

export interface LandingCaptureResult {
  attribution: StoredAttribution;
  sessionId: string;
  isNewTouch: boolean;
}

/**
 * Landing capture: parse UTMs from the current URL, resolve first
 * touch against the ap_attr cookie, persist the cookie when a new
 * window opens, and emit landing_view with the spec 1.2 properties.
 * Returns null when the visit carries no attribution at all (no UTMs
 * and no live first-touch cookie), in which case nothing is emitted.
 */
export function captureAttributionOnLanding(now: Date = new Date()): LandingCaptureResult | null {
  try {
    if (typeof window === "undefined") return null;
    const incoming = parseAttribution(new URL(window.location.href));
    const stored = parseAttributionCookie(readCookieValue(ATTRIBUTION_COOKIE_NAME));
    const resolved = resolveFirstTouch(stored, incoming, now);
    if (!resolved.attribution) return null;
    if (resolved.isNewTouch) writeAttributionCookie(resolved.attribution);
    const sessionId = browserSessionId();
    emitAttributionEvent("landing_view", resolved.attribution, sessionId, {}, window.location.pathname);
    return { attribution: resolved.attribution, sessionId, isNewTouch: resolved.isNewTouch };
  } catch {
    return null;
  }
}

