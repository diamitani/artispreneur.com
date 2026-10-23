import test from "node:test";
import assert from "node:assert/strict";
import {
  countdownLabel,
  daysBucket,
  daysUntilRelease,
  isReadinessMoment,
  isValidReleaseDate,
  loadRelease,
  releasePhase,
  sanitizeReleaseInfo,
  saveRelease,
} from "../lib/activation/release";
import {
  auditAccessForTier,
  buildAuditExport,
  buildAuditPreview,
  canExportAudit,
  isAuditComplete,
  sanitizeAuditAnswers,
  EMPTY_AUDIT_ANSWERS,
  type AuditAnswers,
} from "../lib/activation/audit-gate";
import {
  ACTIVATION_EVENT_TYPES,
  buildEventPayload,
  isActivationEventType,
  sanitizeEventMeta,
} from "../lib/activation/events";

const NOW = new Date("2026-10-23T15:30:00Z"); // a Friday, mid-day UTC

function memStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

/* ---------------- Countdown date math ---------------- */

test("countdown: future, today and past dates", () => {
  assert.equal(daysUntilRelease("2026-10-30", NOW), 7);
  assert.equal(daysUntilRelease("2026-10-24", NOW), 1);
  assert.equal(daysUntilRelease("2026-10-23", NOW), 0);
  assert.equal(daysUntilRelease("2026-10-22", NOW), -1);
  assert.equal(daysUntilRelease("2026-09-23", NOW), -30);
  assert.equal(daysUntilRelease("2027-10-23", NOW), 365);
});

test("countdown: time of day never shifts the day count", () => {
  assert.equal(daysUntilRelease("2026-10-24", new Date("2026-10-23T00:00:01Z")), 1);
  assert.equal(daysUntilRelease("2026-10-24", new Date("2026-10-23T23:59:59Z")), 1);
  assert.equal(daysUntilRelease("2026-10-23", new Date("2026-10-23T23:59:59Z")), 0);
});

test("countdown: invalid dates return null and fail validation", () => {
  assert.equal(daysUntilRelease("not-a-date", NOW), null);
  assert.equal(daysUntilRelease("2026-02-30", NOW), null);
  assert.equal(daysUntilRelease("", NOW), null);
  assert.equal(isValidReleaseDate("2026-10-23"), true);
  assert.equal(isValidReleaseDate("2026-13-01"), false);
  assert.equal(isValidReleaseDate(42), false);
});

test("countdown: labels and phases", () => {
  assert.equal(countdownLabel(0), "Release day is today");
  assert.equal(countdownLabel(1), "1 day to release");
  assert.equal(countdownLabel(14), "14 days to release");
  assert.equal(countdownLabel(-1), "Released 1 day ago");
  assert.equal(countdownLabel(-5), "Released 5 days ago");
  assert.equal(releasePhase(null), "none");
  assert.equal(releasePhase(45), "early");
  assert.equal(releasePhase(30), "readiness");
  assert.equal(releasePhase(7), "pitch_window");
  assert.equal(releasePhase(0), "today");
  assert.equal(releasePhase(-2), "released");
});

test("countdown: upgrade framing only at readiness moments", () => {
  assert.equal(isReadinessMoment(30), true);
  assert.equal(isReadinessMoment(7), true);
  assert.equal(isReadinessMoment(0), true);
  assert.equal(isReadinessMoment(31), false);
  assert.equal(isReadinessMoment(-1), false);
  assert.equal(isReadinessMoment(null), false);
});

test("release storage: round trip through the localStorage pattern, junk rejected", () => {
  const s = memStorage();
  assert.equal(loadRelease(s), null);
  assert.equal(saveRelease(s, { title: " Midnight EP ", date: "2026-11-01" }), true);
  assert.deepEqual(loadRelease(s), { title: "Midnight EP", date: "2026-11-01" });
  assert.equal(saveRelease(s, { title: "X", date: "junk" }), false);
  assert.equal(sanitizeReleaseInfo({ date: "2026-11-01" })?.title, "");
  assert.equal(sanitizeReleaseInfo(null), null);
  assert.equal(daysBucket(0), "today");
  assert.equal(daysBucket(3), "1-7");
  assert.equal(daysBucket(20), "8-30");
  assert.equal(daysBucket(90), "31+");
  assert.equal(daysBucket(-4), "past");
});

/* ---------------- Audit gate ---------------- */

const FULL: AuditAnswers = {
  pro: "none",
  mlc: "no",
  soundexchange: "no",
  worksRegistered: "no",
  splits: "none",
};

const HEALTHY: AuditAnswers = {
  pro: "bmi",
  mlc: "yes",
  soundexchange: "yes",
  worksRegistered: "yes",
  splits: "solo",
};

test("audit: free preview is built from the artist answers, gaps flagged honestly", () => {
  const p = buildAuditPreview(FULL);
  assert.equal(p.complete, true);
  assert.equal(p.answered, 5);
  assert.equal(p.atRisk, 4); // PRO, MLC, SoundExchange, works
  const byId = Object.fromEntries(p.streams.map((s) => [s.id, s.status]));
  assert.deepEqual(byId, { pro: "at_risk", mlc: "at_risk", soundexchange: "at_risk" });
  assert.equal(p.works.status, "at_risk");
});

test("audit: healthy answers preview clean, no invented gaps", () => {
  const p = buildAuditPreview(HEALTHY);
  assert.equal(p.atRisk, 0);
  assert.ok(p.streams.every((s) => s.status === "ok"));
  assert.equal(p.works.status, "ok");
});

test("audit: empty answers are a preview state, never a guessed verdict", () => {
  const p = buildAuditPreview({ ...EMPTY_AUDIT_ANSWERS });
  assert.equal(p.complete, false);
  assert.equal(p.answered, 0);
  assert.equal(p.atRisk, 0);
  assert.equal(p.works.status, "unchecked");
  assert.equal(isAuditComplete({ ...EMPTY_AUDIT_ANSWERS }), false);
});

test("audit gate: preview for free tier, full detail and export only for paid tiers", () => {
  assert.equal(auditAccessForTier("free"), "preview");
  assert.equal(auditAccessForTier("all_access"), "full");
  assert.equal(auditAccessForTier("label"), "full");
  assert.equal(canExportAudit("free", FULL), false);
  assert.equal(canExportAudit("all_access", FULL), true);
  assert.equal(canExportAudit("all_access", { ...EMPTY_AUDIT_ANSWERS }), false);
});

test("audit export: paid export lists fix steps, free or incomplete gets nothing", () => {
  const text = buildAuditExport(FULL, "Nova Reign");
  assert.ok(text);
  assert.match(text!, /Royalty Health Check for Nova Reign/);
  assert.match(text!, /Nothing was looked up in outside databases/);
  assert.match(text!, /not legal or financial advice/);
  assert.equal(buildAuditExport({ ...EMPTY_AUDIT_ANSWERS }), null);
});

test("audit answers: sanitize drops junk values", () => {
  const clean = sanitizeAuditAnswers({ pro: "spotify", mlc: "yes", worksRegistered: 7 });
  assert.equal(clean.pro, "");
  assert.equal(clean.mlc, "yes");
  assert.equal(clean.worksRegistered, "");
  assert.deepEqual(sanitizeAuditAnswers(null), { ...EMPTY_AUDIT_ANSWERS });
});

/* ---------------- Retention events ---------------- */

test("events: the five WS3 types are the canonical constants", () => {
  assert.deepEqual([...ACTIVATION_EVENT_TYPES], [
    "activation",
    "cap_hit",
    "audit_started",
    "audit_completed",
    "release_set",
  ]);
  for (const t of ACTIVATION_EVENT_TYPES) assert.equal(isActivationEventType(t), true);
  assert.equal(isActivationEventType("pageview"), false);
  assert.equal(isActivationEventType(""), false);
  assert.equal(isActivationEventType(undefined), false);
});

test("events: payload shape matches the /api/events contract", () => {
  const p = buildEventPayload("release_set", {
    page: "/app/home",
    anonId: "abc123",
    meta: { days_bucket: "8-30", has_title: true },
  });
  assert.deepEqual(p, {
    type: "release_set",
    page: "/app/home",
    anonId: "abc123",
    meta: { days_bucket: "8-30", has_title: true },
  });
});

test("events: meta carries no PII (email keys and email-shaped values dropped)", () => {
  const meta = sanitizeEventMeta({
    email: "artist@example.com",
    contact_email: "artist@example.com",
    note: "reach me at artist@example.com",
    api_key: "sk-live",
    days_bucket: "1-7",
    at_risk: 2,
    nested: { nope: true },
  });
  assert.deepEqual(meta, { days_bucket: "1-7", at_risk: 2 });
  assert.deepEqual(sanitizeEventMeta(null), {});
  assert.deepEqual(sanitizeEventMeta("junk"), {});
});
