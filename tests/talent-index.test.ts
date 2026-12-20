import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  evaluateClaimEvidence,
  evaluateContactRequest,
  validateCorrection,
} from "../lib/talent-index/claim-contact";
import {
  emptyStore,
  importRows,
  parseCsv,
} from "../lib/talent-index/import-pipeline";
import {
  decideMatch,
  scoreMatch,
  type MatchableEntity,
} from "../lib/talent-index/matching";
import {
  normalizeEmail,
  normalizeName,
  normalizePhone,
  normalizeUrl,
} from "../lib/talent-index/normalize";
import {
  assertPublicPayload,
  containsPrivateValues,
  findPrivateKeys,
  toPublicEntity,
} from "../lib/talent-index/privacy";
import { syntheticSampleRows } from "../lib/talent-index/sample";
import { buildScorecard } from "../lib/talent-index/scorecard";
import { searchEntities } from "../lib/talent-index/search";
import { isVanitySlug } from "../lib/vanity";

const manifest = {
  name: "fixture",
  sourceType: "manual" as const,
  licenseOrTerms: "Fixture data",
  contactBasis: "public_business_contact",
};

function matchable(partial: Partial<MatchableEntity>): MatchableEntity {
  return {
    id: "a",
    canonicalName: "Fixture Artist",
    aliases: [],
    city: "Chicago",
    countryCode: "US",
    organizationName: null,
    identifiers: [],
    contactKeys: [],
    ...partial,
  };
}

test("normalization handles names, emails, phones, and urls", () => {
  assert.equal(normalizeName("  Béyoncé & Friends! "), "beyonce and friends");
  assert.equal(normalizeEmail("  BOOKING@Example.COM "), "booking@example.com");
  assert.equal(normalizeEmail("not-an-email"), null);
  assert.equal(normalizePhone("+1 (312) 555-0100"), "+13125550100");
  assert.equal(normalizePhone("123"), null);
  assert.equal(
    normalizeUrl("https://www.Example.com/artist/?utm_source=x"),
    "example.com/artist",
  );
});

test("name alone never merges or reaches review", () => {
  const result = scoreMatch(matchable({}), matchable({ id: "b" }));
  assert.equal(decideMatch(result.probability), "separate");
});

test("exact strong identifier auto-merges", () => {
  const result = scoreMatch(
    matchable({ identifiers: [{ scheme: "spotify", normalizedValue: "abc" }] }),
    matchable({ id: "b", identifiers: [{ scheme: "spotify", normalizedValue: "abc" }] }),
  );
  assert.equal(decideMatch(result.probability), "auto_merge");
  assert.ok(result.reasons.includes("exact_spotify_id"));
});

test("exact contact plus compatible name auto-merges, mismatch reviews", () => {
  const compatible = scoreMatch(
    matchable({ contactKeys: ["a@example.invalid"] }),
    matchable({ id: "b", contactKeys: ["a@example.invalid"] }),
  );
  assert.equal(decideMatch(compatible.probability), "auto_merge");
  const mismatch = scoreMatch(
    matchable({ contactKeys: ["a@example.invalid"] }),
    matchable({ id: "b", canonicalName: "Totally Different", contactKeys: ["a@example.invalid"] }),
  );
  assert.equal(decideMatch(mismatch.probability), "review");
});

test("fixture import matches duplicates, quarantines bad rows, stays idempotent", () => {
  const csv = readFileSync("tests/fixtures/talent-index/sample-import.csv", "utf8");
  const rows = parseCsv(csv);
  const first = importRows(emptyStore(), rows, manifest, { mode: "apply-local" });
  assert.equal(first.report.rowsRead, 6);
  assert.equal(first.report.rowsQuarantined, 1);
  assert.equal(first.report.entitiesMatched, 1);
  assert.equal(first.store.entities.length, 4);
  const second = importRows(first.store, rows, manifest, { mode: "apply-local" });
  assert.equal(second.report.entitiesCreated, 0);
  assert.equal(second.report.duplicatesSkipped, 5);
  assert.equal(second.store.entities.length, 4);
});

test("dry-run does not mutate the caller store", () => {
  const store = emptyStore();
  const result = importRows(store, syntheticSampleRows(10), manifest, { mode: "dry-run" });
  assert.equal(store.entities.length, 0);
  assert.ok(result.store.entities.length > 0);
});

test("1000-record synthetic sample imports with review queue and scorecard", () => {
  const result = importRows(emptyStore(), syntheticSampleRows(1000), manifest, {
    mode: "apply-local",
  });
  assert.equal(result.report.rowsRead, 1003);
  assert.equal(result.report.duplicatesSkipped, 1);
  assert.ok(result.report.reviewCandidates >= 1);
  const scorecard = buildScorecard(result.store);
  assert.equal(scorecard.canonicalEntities, result.store.entities.length);
  assert.equal(scorecard.entitiesWithRolePct, 100);
  assert.ok(scorecard.entitiesWithLawfulContactRoutePct > 40);
});

test("search filters, facets, and typo tolerance work on public projections", () => {
  const result = importRows(emptyStore(), syntheticSampleRows(200), manifest, {
    mode: "apply-local",
  });
  const producers = searchEntities(result.store.entities, { role: "producer", limit: 5 });
  assert.ok(producers.total > 0);
  assert.ok(producers.results.every((e) => e.roles.includes("producer")));
  assert.ok(producers.facets.role.length > 0);
  const typo = searchEntities(result.store.entities, { q: "prodcer", limit: 5 });
  assert.ok(typo.total > 0);
  const chicago = searchEntities(result.store.entities, { city: "Chicago", limit: 5 });
  assert.ok(chicago.results.every((e) => e.city === "Chicago"));
});

test("public payloads contain no private keys or contact values", () => {
  const result = importRows(emptyStore(), syntheticSampleRows(50), manifest, {
    mode: "apply-local",
  });
  const search = searchEntities(result.store.entities, { limit: 10 });
  const privateValues = result.store.contactPoints
    .map((p) => p.value)
    .filter((v): v is string => Boolean(v));
  assert.deepEqual(findPrivateKeys(search), []);
  assert.equal(containsPrivateValues(search, privateValues), false);
  assert.doesNotThrow(() => assertPublicPayload(search, privateValues));
  const entity = result.store.entities[0];
  const pub = toPublicEntity(entity);
  assert.equal("artistListingId" in pub, false);
  assert.throws(() => assertPublicPayload({ contact_email: "x@example.invalid" }));
});

test("claim evidence requires strong proof for auto approval", () => {
  const result = importRows(emptyStore(), syntheticSampleRows(5), manifest, {
    mode: "apply-local",
  });
  const entity = result.store.entities.find((e) =>
    result.store.contactPoints.some((p) => p.entityId === e.id),
  );
  assert.ok(entity);
  const points = result.store.contactPoints.filter((p) => p.entityId === entity.id);
  const weak = evaluateClaimEvidence({
    claimantEmail: "someone@else.example",
    entity,
    contactPoints: points,
    evidence: [],
  });
  assert.equal(weak.decision, "manual_review");
  const strong = evaluateClaimEvidence({
    claimantEmail: points[0].normalizedValue,
    entity,
    contactPoints: points,
    evidence: ["social_profile"],
  });
  assert.equal(strong.decision, "auto_approve");
});

test("contact requests queue only with a lawful route and within rate limits", () => {
  const result = importRows(emptyStore(), syntheticSampleRows(5), manifest, {
    mode: "apply-local",
  });
  const entity = result.store.entities.find((e) => e.contactRouteExists);
  assert.ok(entity);
  const points = result.store.contactPoints.filter((p) => p.entityId === entity.id);
  const ok = evaluateContactRequest({
    senderUserId: "user-1",
    entity,
    contactPoints: points,
    purpose: "Booking inquiry",
    message: "We would like to discuss a paid live booking next month.",
    recentRequestsFromSender: 0,
    recentRequestsToEntity: 0,
  });
  assert.equal(ok.decision, "queue_not_sent");
  const optedOut = evaluateContactRequest({
    senderUserId: "user-1",
    entity,
    contactPoints: points.map((p) => ({ ...p, consentStatus: "opted_out" as const })),
    purpose: "Booking inquiry",
    message: "We would like to discuss a paid live booking next month.",
    recentRequestsFromSender: 0,
    recentRequestsToEntity: 0,
  });
  assert.equal(optedOut.decision, "reject");
  const rateLimited = evaluateContactRequest({
    senderUserId: "user-1",
    entity,
    contactPoints: points,
    purpose: "Booking inquiry",
    message: "We would like to discuss a paid live booking next month.",
    recentRequestsFromSender: 20,
    recentRequestsToEntity: 0,
  });
  assert.equal(rateLimited.decision, "reject");
});

test("correction validation rejects unsupported fields", () => {
  assert.equal(validateCorrection("city", "Chicago"), null);
  assert.equal(validateCorrection("contact_email", "x@example.invalid"), "unsupported_correction_field");
});

test("migration is additive, private by default, and seeds roles", () => {
  const sql = readFileSync("supabase/migrations/063_music_talent_index.sql", "utf8");
  assert.match(sql, /create table if not exists public\.talent_entities/);
  assert.match(sql, /references public\.artist_listings\(id\) on delete set null/);
  assert.match(sql, /references public\.directory_listings\(id\) on delete set null/);
  assert.match(sql, /references public\.venues\(id\) on delete set null/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.%I from anon, authenticated/);
  assert.match(sql, /create or replace view public\.talent_entities_public/);
  assert.match(sql, /contact_route_exists/);
  assert.doesNotMatch(sql, /drop table if exists public\.(directory_listings|artist_listings|venues)\b/);
  const viewSection = sql.split("create or replace view public.talent_entities_public")[1].split("comment on view")[0];
  assert.doesNotMatch(viewSection, /cp\.value as|contact_email|contact_phone/);
  assert.equal((sql.match(/\('artist', 'Artist', 'creative'\)/g) ?? []).length, 1);
});

test("talent-index route is reserved from vanity slugs", () => {
  assert.equal(isVanitySlug("talent-index"), false);
});
