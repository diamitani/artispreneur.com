import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ATTRIBUTION_COOKIE_NAME,
  ATTRIBUTION_WINDOW_DAYS,
  CAMPAIGN_IDS,
  FUNNEL_EVENT_TYPES,
  artistSubtypeFromProfileRow,
  buildEntryFields,
  buildReferralCreditEventMeta,
  buildSignerEventMeta,
  buildSignupCompletedMeta,
  generateSessionId,
  getOrCreateSessionId,
  isFunnelEventType,
  isValidCampaign,
  parseAttribution,
  parseAttributionCookie,
  resolveFirstTouch,
  sanitizeAttributionMeta,
  sanitizeLandingPage,
  sanitizeUtmValue,
  serializeAttributionCookie,
  withAttributionMeta,
  type Attribution,
  type StoredAttribution,
} from "../lib/attribution";
import { REFERRAL_COOKIE_NAME } from "../lib/referral";

const T0 = new Date("2026-10-01T12:00:00Z");

function stored(overrides: Partial<StoredAttribution> = {}): StoredAttribution {
  return {
    utm_source: "meta",
    utm_medium: "paid_social",
    utm_campaign: "c3_epk",
    utm_content: "primary",
    utm_term: null,
    landing_page: "/services/create-an-epk",
    capturedAt: T0.toISOString(),
    ...overrides,
  };
}

function incoming(overrides: Partial<Attribution> = {}): Attribution {
  return {
    utm_source: "tiktok",
    utm_medium: "paid_social",
    utm_campaign: "c1_recover",
    utm_content: "urgency",
    utm_term: null,
    landing_page: "/recover",
    ...overrides,
  };
}

function memStore() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

/* ---------------- Campaign whitelist ---------------- */

test("campaign set is exactly the fixed spec 1.1 set plus the 60-day followers campaign", () => {
  assert.deepEqual([...CAMPAIGN_IDS], [
    "c1_recover", "c2_contracts", "c3_epk", "c4_worth", "c5_label_os", "c6_directory",
    "c7_daily_news", "c8_free_ai_key", "c9_academy", "c10_points_referral",
    "c11_llc_ein", "c12_mission_20k", "60day_followers",
  ]);
  for (const c of CAMPAIGN_IDS) assert.equal(isValidCampaign(c), true);
});

test("parseAttribution keeps valid campaigns from URL, params, and query string", () => {
  const fromUrl = parseAttribution(new URL("https://www.artispreneur.com/recover?utm_source=meta&utm_medium=paid_social&utm_campaign=c1_recover&utm_content=proof_dj"));
  assert.equal(fromUrl?.utm_campaign, "c1_recover");
  assert.equal(fromUrl?.utm_source, "meta");
  assert.equal(fromUrl?.utm_content, "proof_dj");
  assert.equal(fromUrl?.landing_page, "/recover");

  const fromParams = parseAttribution(new URLSearchParams("utm_source=email_lane&utm_medium=email&utm_campaign=c10_points_referral"));
  assert.equal(fromParams?.utm_campaign, "c10_points_referral");

  const fromString = parseAttribution("?utm_source=LINKEDIN&utm_campaign=C12_MISSION_20K");
  assert.equal(fromString?.utm_source, "linkedin");
  assert.equal(fromString?.utm_campaign, "c12_mission_20k");
});

test("unknown campaign values are dropped, never stored; other fields survive", () => {
  const a = parseAttribution(new URLSearchParams("utm_source=meta&utm_medium=paid_social&utm_campaign=c99_free_money&utm_content=primary"));
  assert.equal(a?.utm_campaign, null);
  assert.equal(a?.utm_source, "meta");
  assert.equal(a?.utm_content, "primary");
  assert.equal(isValidCampaign("c99_free_money"), false);
  assert.equal(isValidCampaign("recover"), false);
  assert.equal(isValidCampaign(""), false);
  assert.equal(isValidCampaign(null), false);
});

test("no UTM parameters means no attribution at all", () => {
  assert.equal(parseAttribution(new URLSearchParams("foo=bar")), null);
  assert.equal(parseAttribution(new URL("https://www.artispreneur.com/pricing")), null);
  assert.equal(parseAttribution(null), null);
  assert.equal(parseAttribution(undefined), null);
  assert.equal(parseAttribution(""), null);
});

/* ---------------- Sanitization ---------------- */

test("sanitization caps length, folds junk characters, lowercases", () => {
  assert.equal(sanitizeUtmValue("  Meta Ads!! "), "meta_ads");
  assert.equal(sanitizeUtmValue("x".repeat(80), 40)?.length, 40);
  assert.equal(sanitizeUtmValue("proof_dj"), "proof_dj");
  assert.equal(sanitizeUtmValue(""), null);
  assert.equal(sanitizeUtmValue(42), null);
  assert.equal(sanitizeUtmValue(null), null);
});

test("PII-shaped values are dropped, not stored", () => {
  assert.equal(sanitizeUtmValue("artist@example.com"), null);
  assert.equal(sanitizeUtmValue("call 312-555-0147 now"), null);
  const a = parseAttribution(new URLSearchParams("utm_source=artist@example.com&utm_medium=email&utm_campaign=c3_epk"));
  assert.equal(a?.utm_source, null);
  assert.equal(a?.utm_medium, "email");
  assert.equal(a?.utm_campaign, "c3_epk");
});

test("landing page is a clean path only", () => {
  assert.equal(sanitizeLandingPage("/recover?utm_campaign=c1_recover#top"), "/recover");
  assert.equal(sanitizeLandingPage("https://www.artispreneur.com/worth"), "/worth");
  assert.equal(sanitizeLandingPage("https://evil.example.com/phish"), "/phish");
  assert.equal(sanitizeLandingPage("javascript:alert(1)"), null);
  assert.equal(sanitizeLandingPage(""), null);
});

/* ---------------- First touch ---------------- */

test("first touch wins inside the 30 day window and is never overwritten", () => {
  assert.equal(ATTRIBUTION_WINDOW_DAYS, 30);
  const day29 = new Date(T0.getTime() + 29 * 24 * 60 * 60 * 1000);
  const r = resolveFirstTouch(stored(), incoming(), day29);
  assert.equal(r.isNewTouch, false);
  assert.equal(r.attribution?.utm_campaign, "c3_epk");
  assert.equal(r.attribution?.capturedAt, T0.toISOString());
  // Boundary: exactly 30 days is still inside the window.
  const day30 = new Date(T0.getTime() + 30 * 24 * 60 * 60 * 1000);
  assert.equal(resolveFirstTouch(stored(), incoming(), day30).attribution?.utm_campaign, "c3_epk");
});

test("first touch expires after 30 days and a new touch opens a new window", () => {
  const after = new Date(T0.getTime() + 30 * 24 * 60 * 60 * 1000 + 1000);
  const r = resolveFirstTouch(stored(), incoming(), after);
  assert.equal(r.isNewTouch, true);
  assert.equal(r.expired, true);
  assert.equal(r.attribution?.utm_campaign, "c1_recover");
  assert.equal(r.attribution?.capturedAt, after.toISOString());
});

test("first touch with no stored or no incoming touch resolves gracefully", () => {
  const fresh = resolveFirstTouch(null, incoming(), T0);
  assert.equal(fresh.isNewTouch, true);
  assert.equal(fresh.attribution?.utm_campaign, "c1_recover");
  const keep = resolveFirstTouch(stored(), null, T0);
  assert.equal(keep.attribution?.utm_campaign, "c3_epk");
  assert.equal(resolveFirstTouch(null, null, T0).attribution, null);
  assert.equal(resolveFirstTouch(stored({ capturedAt: "junk" }), incoming(), T0).attribution?.utm_campaign, "c1_recover");
});

/* ---------------- Cookie ---------------- */

test("attribution cookie is distinct from the WS4b referral cookie and round trips", () => {
  assert.equal(ATTRIBUTION_COOKIE_NAME, "ap_attr");
  assert.notEqual(ATTRIBUTION_COOKIE_NAME, REFERRAL_COOKIE_NAME);
  const raw = serializeAttributionCookie(stored());
  assert.deepEqual(parseAttributionCookie(raw), stored());
  assert.deepEqual(parseAttributionCookie(decodeURIComponent(raw)), stored());
});

test("cookie parsing drops bogus campaigns and junk payloads", () => {
  const bogus = serializeAttributionCookie(stored({ utm_campaign: "c99_nope" as never }));
  assert.equal(parseAttributionCookie(bogus)?.utm_campaign, null);
  assert.equal(parseAttributionCookie("not json at all"), null);
  assert.equal(parseAttributionCookie(""), null);
  assert.equal(parseAttributionCookie(null), null);
  assert.equal(parseAttributionCookie(encodeURIComponent(JSON.stringify({ capturedAt: "2026-10-01T00:00:00Z" }))), null);
});

/* ---------------- Session id ---------------- */

test("session id is generated once and reused from storage", () => {
  const s = memStore();
  const first = getOrCreateSessionId(s);
  assert.ok(first.length >= 8);
  assert.equal(getOrCreateSessionId(s), first);
  assert.notEqual(generateSessionId(), generateSessionId());
});

/* ---------------- Funnel whitelist (the real one the route uses) ---------------- */

test("funnel spine is exactly the canonical spec 1.2 set", () => {
  assert.deepEqual([...FUNNEL_EVENT_TYPES], [
    "landing_view", "signup_started", "signup_completed", "activation_completed",
    "pricing_viewed", "checkout_started", "paid_subscribed", "refund", "day30_retained",
  ]);
  for (const t of FUNNEL_EVENT_TYPES) assert.equal(isFunnelEventType(t), true);
  assert.equal(isFunnelEventType("pageview"), false);
  assert.equal(isFunnelEventType("activation"), false);
});

test("/api/events whitelist consumes the real funnel set and the shared sanitizer", () => {
  const route = readFileSync(new URL("../app/api/events/route.ts", import.meta.url), "utf8");
  assert.ok(route.includes("FUNNEL_EVENT_TYPES"), "route must spread the shared funnel whitelist");
  assert.ok(route.includes("sanitizeAttributionMeta"), "route meta cleaning must use the shared sanitizer");
  assert.ok(route.includes('from "@/lib/attribution"'), "route must import the whitelist from lib/attribution");
  // Pre-existing WS3/WS7 types survive the append-only extension.
  for (const t of ["activation", "cap_hit", "intent_detected", "pal_plan_created", "pageview", "nudge_shown"]) {
    assert.ok(route.includes(`"${t}"`), `existing type ${t} must stay whitelisted`);
  }
});

/* ---------------- Meta sanitizer ---------------- */

test("meta sanitizer keeps the full attribution set on any event", () => {
  const meta = withAttributionMeta({ feature: "epk_builder", step: 2 }, stored(), "sess123");
  assert.equal(meta.utm_source, "meta");
  assert.equal(meta.utm_medium, "paid_social");
  assert.equal(meta.utm_campaign, "c3_epk");
  assert.equal(meta.utm_content, "primary");
  assert.equal(meta.landing_page, "/services/create-an-epk");
  assert.equal(meta.session_id, "sess123");
  assert.equal(meta.feature, "epk_builder");
  assert.equal(meta.step, 2);
});

test("meta sanitizer validates attribution keys and strips PII like WS3", () => {
  const meta = sanitizeAttributionMeta({
    utm_campaign: "c99_bogus",
    utm_source: "meta",
    session_id: "s".repeat(100),
    amount_paid_cents: 4950,
    email: "artist@example.com",
    contact_note: "reach me at artist@example.com",
    nested: { nope: true },
    ok_flag: true,
  });
  assert.equal(meta.utm_campaign, undefined, "bogus campaign dropped from meta");
  assert.equal(meta.utm_source, "meta");
  assert.equal((meta.session_id as string).length, 64);
  assert.equal(meta.amount_paid_cents, 4950);
  assert.deepEqual(Object.keys(meta).sort(), ["amount_paid_cents", "ok_flag", "session_id", "utm_source"]);
  assert.equal(sanitizeAttributionMeta({ amount_paid_cents: -5 }).amount_paid_cents, undefined);
  assert.deepEqual(sanitizeAttributionMeta(null), {});
  assert.deepEqual(sanitizeAttributionMeta("junk"), {});
});

/* ---------------- Entry-field mapping ---------------- */

test("entry fields map from a signup payload: attribution + profile subtype", () => {
  const entry = buildEntryFields(stored(), { music_subtypes: ["producer", "dj"], artist_kind: "musician" });
  assert.deepEqual(entry, {
    entry_campaign: "c3_epk",
    entry_source: "meta",
    entry_medium: "paid_social",
    entry_content: "primary",
    entry_landing_page: "/services/create-an-epk",
    entry_artist_subtype: "producer",
    entry_captured_at: T0.toISOString(),
  });
});

test("artist subtype reads the type fields that exist and may be null", () => {
  assert.equal(artistSubtypeFromProfileRow({ music_subtypes: ["dj"] }), "dj");
  assert.equal(artistSubtypeFromProfileRow({ musicSubtypes: ["songwriter"] }), "songwriter");
  assert.equal(artistSubtypeFromProfileRow({ artist_subtype: "session_artist" }), "session_artist");
  assert.equal(artistSubtypeFromProfileRow({ music_subtypes: ["bogus", "producer"] }), "producer");
  assert.equal(artistSubtypeFromProfileRow({ music_subtypes: [] }), null);
  assert.equal(artistSubtypeFromProfileRow({}), null);
  assert.equal(artistSubtypeFromProfileRow(null), null);
  assert.equal(buildEntryFields(null, null).entry_artist_subtype, null);
  assert.equal(buildEntryFields(null, null).entry_campaign, null);
});

/* ---------------- C10 seam ---------------- */

test("signup_completed meta carries referrer fields without duplicating WS4b storage", () => {
  const meta = buildSignupCompletedMeta({
    attribution: stored({ utm_campaign: "c10_points_referral" }),
    sessionId: "sess9",
    profileRow: { music_subtypes: ["dj"] },
    referrerUserId: "user-referrer",
    referralLinkId: "AP12345678",
  });
  assert.equal(meta.utm_campaign, "c10_points_referral");
  assert.equal(meta.referrer_user_id, "user-referrer");
  assert.equal(meta.referral_link_id, "AP12345678");
  assert.equal(meta.artist_subtype, "dj");
  const entry = buildEntryFields(stored(), { music_subtypes: ["dj"] });
  assert.ok(!("referrer_user_id" in entry), "entry fields must not fork the WS4b referrer columns");
});

test("referral credit event meta exposes amount_paid_cents for the 20 percent computation", () => {
  const meta = buildReferralCreditEventMeta({
    referrerUserId: "user-referrer",
    referralLinkId: "AP12345678",
    amountPaidCents: 4950,
  });
  assert.equal(meta.referrer_user_id, "user-referrer");
  assert.equal(meta.referral_link_id, "AP12345678");
  assert.equal(meta.amount_paid_cents, 4950);
});

/* ---------------- Signer seam ---------------- */

test("signer meta uses a separate anonymous id and never mixes with sender attribution", () => {
  const meta = buildSignerEventMeta("signer-abc", {
    utm_campaign: "c2_contracts",
    session_id: "sender-session",
    referrer_user_id: "user-1",
    sheet_status: "signed",
  });
  assert.equal(meta.signer_anon_id, "signer-abc");
  assert.equal(meta.sheet_status, "signed");
  assert.equal(meta.utm_campaign, undefined);
  assert.equal(meta.session_id, undefined);
  assert.equal(meta.referrer_user_id, undefined);
});

/* ---------------- Storage seams: migration + wiring ---------------- */

test("migration 040 adds the entry columns additively with the fixed campaign check", () => {
  const sql = readFileSync(new URL("../supabase/migrations/040_attribution.sql", import.meta.url), "utf8");
  for (const col of ["entry_campaign", "entry_source", "entry_medium", "entry_content", "entry_landing_page", "entry_artist_subtype", "entry_captured_at"]) {
    assert.ok(sql.includes(`add column if not exists ${col}`), `missing column ${col}`);
  }
  for (const c of CAMPAIGN_IDS) assert.ok(sql.includes(`'${c}'`), `campaign check missing ${c}`);
  assert.ok(sql.includes("profiles_entry_campaign_idx"), "scoreboard cohort index required");
  assert.ok(!/create table/i.test(sql), "040 must not create tables or fork WS4b storage");
});

test("signup path calls the fail-graceful persist helper", () => {
  const confirm = readFileSync(new URL("../lib/auth/confirm.ts", import.meta.url), "utf8");
  assert.ok(confirm.includes("persistSignupAttribution"), "auth confirm must persist attribution on signup completion");
  assert.ok(confirm.includes("ATTRIBUTION_COOKIE_NAME"), "auth confirm must read the ap_attr cookie");
  const component = readFileSync(new URL("../components/attribution/AttributionCapture.tsx", import.meta.url), "utf8");
  assert.ok(component.includes("captureAttributionOnLanding"), "capture component must run the landing capture");
});

/* ---------------- Graceful pure helpers ---------------- */

test("pure helpers never throw on missing or malformed input", () => {
  assert.deepEqual(buildEntryFields(undefined, undefined), {
    entry_campaign: null, entry_source: null, entry_medium: null, entry_content: null,
    entry_landing_page: null, entry_artist_subtype: null, entry_captured_at: null,
  });
  assert.deepEqual(withAttributionMeta(undefined, null, null), {});
  assert.equal(buildSignerEventMeta("", {}).signer_anon_id, undefined);
  assert.equal(parseAttribution("%%%not-a-query%%%")?.utm_campaign ?? null, null);
});
