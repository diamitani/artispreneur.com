import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  buildFilingDraft,
  buildLookupQueue,
  buildSpineWorks,
  buildWorthView,
  canBeArtistVisible,
  coverageByRoute,
  deadlineFirst,
  moduleOrderForSubtypes,
  operatorResultToRegistration,
  registrationBlocked,
  rosterRollup,
  runMismatchRules,
  spineCompleteness,
  splitsBlockReason,
  withVisibility,
  type Registration,
  type SpineFinding,
  type SpineSplitRow,
  type SpineTrackRow,
} from "../lib/spine/model";
import { runCoverageAudit } from "../lib/spine/audit";
import { lookupMlcWork, mlcConfigured, mlcConfigFromEnv } from "../lib/spine/mlc";

const CITE = { source: "Operator lookup, BMI repertoire", lookupDate: "2026-10-23" };

function track(over: Partial<SpineTrackRow> = {}): SpineTrackRow {
  return { id: "t1", user_id: "u1", title: "Blue Sky", isrc: "USABC1234567", status: "released", metadata: { iswc: "T123456789" }, ...over };
}
function split(over: Partial<SpineSplitRow> = {}): SpineSplitRow {
  return {
    track_id: "t1", user_id: "u1", collaborator_name: "Pat Diamitani", role: "songwriter",
    publishing_percentage: 100, master_percentage: 100, pro_affiliation: "BMI", pro_cae_ipi: "123456789",
    signature_status: "signed", ...over,
  };
}
function reg(over: Partial<Registration> = {}): Registration {
  return { workKey: "blue sky", registry: "mlc", status: "registered", source: "operator", lookupDate: "2026-10-23", citation: CITE, externalRef: null, ...over };
}

test("spine CRUD round trip on the read model: track plus splits assemble into a work", () => {
  const works = buildSpineWorks([track()], [split()]);
  assert.equal(works.length, 1);
  assert.equal(works[0].title, "Blue Sky");
  assert.equal(works[0].iswc, "T123456789");
  assert.equal(works[0].publishingTotal, 100);
  assert.equal(works[0].splitsSigned, true);
  // Round trip: rebuild from the assembled shape keeps identifiers.
  const again = buildSpineWorks([track({ iswc: works[0].iswc })], [split()]);
  assert.equal(again[0].workKey, works[0].workKey);
});

test("splits not 100 percent blocks registration status, signed 100 does not", () => {
  const bad = buildSpineWorks([track()], [split({ publishing_percentage: 60 }), split({ collaborator_name: "Co Writer", publishing_percentage: 30, master_percentage: 0 })]);
  assert.equal(bad[0].publishingTotal, 90);
  assert.ok(splitsBlockReason(bad[0])?.includes("90"));
  assert.equal(registrationBlocked(bad[0]), true);
  assert.equal(buildFilingDraft(bad[0], "mlc"), null);
  const good = buildSpineWorks([track()], [split()]);
  assert.equal(registrationBlocked(good[0]), false);
  const unsigned = buildSpineWorks([track()], [split({ signature_status: "pending_signature" })]);
  assert.equal(registrationBlocked(unsigned[0]), true);
});

test("finding without a citation cannot be artist visible", () => {
  const f: SpineFinding = {
    workKey: "blue sky", registry: "mlc", ruleId: "x", severity: "high", title: "t", detail: "",
    citation: null, deadline: null, estimatedLowUsd: null, estimatedHighUsd: null, estimateBasis: null, artistVisible: true,
  };
  assert.equal(canBeArtistVisible(f), false);
  assert.equal(withVisibility(f).artistVisible, false);
  assert.equal(withVisibility({ ...f, citation: CITE }).artistVisible, true);
  assert.equal(canBeArtistVisible({ ...f, citation: { source: "", lookupDate: "" } }), false);
});

test("audit run on a seeded artist produces cited findings, deadline first", () => {
  const works = buildSpineWorks(
    [track()],
    [split({ publishing_percentage: 50 }), split({ collaborator_name: "Pat Diamitani Jr", publishing_percentage: 40, master_percentage: 0, signature_status: "signed" })],
    [reg({ registry: "ascap", status: "registered" }), reg({ registry: "mlc", status: "missing" })],
  );
  const result = runCoverageAudit({
    works, pro: "bmi", operatorRegistrations: [], mlcRegistrations: [],
    deadlines: { mlc: "2026-11-01" },
    estimateFor: () => ({ low: 100, high: 400, basis: "Seeded test range" }),
  });
  assert.ok(result.findings.length >= 2);
  assert.ok(result.findings.every((f) => f.citation !== null));
  const withDeadline = result.findings.findIndex((f) => f.deadline);
  assert.equal(withDeadline, 0, "deadline case must sort first");
  assert.ok(result.reportText.includes("Deadline cases first"));
  assert.ok(result.queue.length > 0, "unchecked routes become operator lookup tasks");
});

test("mismatch rules: present in one registry absent in another, ISWC missing at MLC", () => {
  const works = buildSpineWorks(
    [track({ metadata: {} })],
    [split()],
    [reg({ registry: "ascap", status: "registered" }), reg({ registry: "mlc", status: "registered" })],
  );
  const findings = runMismatchRules({ works, citationFor: () => CITE });
  assert.ok(findings.some((f) => f.ruleId === "iswc_missing_at_mlc"));
  const missing = buildSpineWorks([track()], [split()], [reg({ registry: "ascap", status: "registered" }), reg({ registry: "soundexchange", status: "missing" })]);
  const f2 = runMismatchRules({ works: missing, citationFor: () => CITE });
  assert.ok(f2.some((f) => f.ruleId === "present_one_absent_another" && f.registry === "soundexchange"));
});

test("roster rollup math on a seeded roster", () => {
  const mk = (id: string, name: string) => ({
    artistUserId: id, artistName: name,
    works: buildSpineWorks([track({ id, title: name })], [split({ track_id: id })], [reg({ workKey: name.toLowerCase() })]),
    findings: [{
      workKey: name.toLowerCase(), registry: "mlc" as const, ruleId: "present_one_absent_another", severity: "high" as const,
      title: "gap", detail: "", citation: CITE, deadline: "2999-01-01", estimatedLowUsd: 100, estimatedHighUsd: 200, estimateBasis: "test", artistVisible: true,
    }],
  });
  const rollup = rosterRollup([mk("a", "Alpha"), mk("b", "Beta")], "2026-10-23");
  assert.equal(rollup.totalArtists, 2);
  assert.equal(rollup.totalGaps, 2);
  assert.equal(rollup.totalDeadlines, 2);
  assert.equal(rollup.estimatedLowUsd, 200);
  assert.equal(rollup.estimatedHighUsd, 400);
});

test("no filing guarantee: audit module exposes no filing function and drafts are proposals only", () => {
  const auditSrc = readFileSync(join(process.cwd(), "lib/spine/audit.ts"), "utf8");
  const modelSrc = readFileSync(join(process.cwd(), "lib/spine/model.ts"), "utf8");
  const mlcSrc = readFileSync(join(process.cwd(), "lib/spine/mlc.ts"), "utf8");
  for (const src of [auditSrc, modelSrc, mlcSrc]) {
    assert.ok(!/export (async )?function (file|submit|post)[A-Z]/.test(src), "no filing or submit export");
    assert.ok(!src.includes("method: \"POST\"") && !src.includes("method: 'POST'"), "no POST to a registry");
  }
  const draft = buildFilingDraft(buildSpineWorks([track()], [split()])[0], "mlc");
  assert.ok(draft);
  assert.equal(draft.action, "spine_filing_draft");
  assert.ok(draft.summary.toLowerCase().includes("draft only"));
});

test("operator results require source and lookup date to become cited registrations", () => {
  assert.equal(operatorResultToRegistration({ workKey: "blue sky", registry: "mlc", status: "missing", source: "", lookupDate: "" }), null);
  const ok = operatorResultToRegistration({ workKey: "blue sky", registry: "mlc", status: "missing", source: "MLC public search", lookupDate: "2026-10-23" });
  assert.ok(ok && ok.citation);
});

test("MLC connector: unset credentials report not configured, never fabricated", async () => {
  const cfg = mlcConfigFromEnv({});
  assert.equal(mlcConfigured(cfg), false);
  const res = await lookupMlcWork(cfg, { workKey: "blue sky", title: "Blue Sky" });
  assert.equal(res.state, "not_configured");
  const fakeFetch = async () => ({ ok: true, json: async () => ({ works: [{ title: "Blue Sky", iswc: "T1" }] }) }) as unknown as Response;
  const found = await lookupMlcWork({ baseUrl: "https://example.invalid", apiKey: "x" }, { workKey: "blue sky", title: "Blue Sky" }, fakeFetch as typeof fetch, "2026-10-23");
  assert.equal(found.state, "found");
  if (found.state === "found") assert.equal(found.registration.citation?.source, "The MLC Public Search API");
});

test("completeness scoring and subtype module ordering", () => {
  const works = buildSpineWorks([track()], [split()], [reg()]);
  const c = spineCompleteness({ hasLegalName: true, hasProAffiliation: true, hasIpi: true, works, artistTypeSet: true });
  assert.ok(c.pct >= 80);
  assert.equal(moduleOrderForSubtypes(["dj"])[0], "deadlines");
  assert.equal(moduleOrderForSubtypes(["session_artist"])[0], "credits");
  assert.equal(moduleOrderForSubtypes([])[0], "coverage");
});

test("worth view: no cited findings means no estimate, range only with basis", () => {
  const works = buildSpineWorks([track()], [split()]);
  const empty = buildWorthView({ works, findings: [], dsp: [] });
  assert.equal(empty.estimatedLowUsd, null);
  assert.ok(empty.nextAction.length > 0);
  const withF = buildWorthView({
    works,
    findings: [{ workKey: "blue sky", registry: "mlc", ruleId: "r", severity: "high", title: "Gap", detail: "", citation: CITE, deadline: "2026-12-01", estimatedLowUsd: 50, estimatedHighUsd: 150, estimateBasis: "Cited audit range", artistVisible: true }],
    dsp: [{ track_id: "t1", platform: "spotify", stream_count: 1000, estimated_royalties: 40, unclaimed_royalties: 5, last_synced_at: "2026-10-20T00:00:00Z" }],
  });
  assert.equal(withF.estimatedLowUsd, 50);
  assert.equal(withF.catalogEstimatedUsd, 40);
  assert.equal(withF.catalogRefreshDate, "2026-10-20T00:00:00Z");
  assert.equal(withF.deadlines.length, 1);
});

test("coverage routes cover all seven registries and lookup queue reuses deep links", () => {
  const works = buildSpineWorks([track()], [split()]);
  const routes = coverageByRoute(works);
  assert.equal(routes.length, 7);
  const queue = buildLookupQueue(works, "ascap");
  assert.ok(queue.some((t) => t.url.includes("ascap.com/repertory")));
  assert.ok(queue.some((t) => t.registry === "prs"));
  const sorted = deadlineFirst([{ deadline: null, severity: "high" }, { deadline: "2026-11-01", severity: "low" }]);
  assert.equal(sorted[0].deadline, "2026-11-01");
});

test("mission progress: distance to $20,000 from ledger income only, closing actions named", async () => {
  const { buildProgress20k, MISSION_TARGET_ANNUAL_USD, MISSION_ANCHORS } = await import("../lib/spine/model");
  assert.equal(MISSION_TARGET_ANNUAL_USD, 20000);
  // Anchors are the sourced Loud and Clear figures. No $20K cohort count exists anywhere.
  assert.equal(MISSION_ANCHORS.artistsAt10kPlus, 81000);
  assert.equal(MISSION_ANCHORS.artistsAt100kPlus, 13800);
  assert.equal(MISSION_ANCHORS.artistsAt1mPlus, 1500);
  assert.ok(!("artistsAt20kPlus" in MISSION_ANCHORS));
  const works = buildSpineWorks(
    [track()],
    [split({ signature_status: "pending_signature" })],
    [reg({ registry: "ascap", status: "registered" }), reg({ registry: "mlc", status: "missing" })],
  );
  const noLedger = buildProgress20k({ works, findings: [], dspUnclaimedUsd: 25 });
  assert.equal(noLedger.annualIncomeUsd, null);
  assert.equal(noLedger.distanceUsd, null);
  assert.equal(noLedger.pct, null);
  const ids = noLedger.closingActions.map((a) => a.id);
  assert.ok(ids.includes("unclaimed_royalties"));
  assert.ok(ids.includes("unsigned_splits"));
  const withLedger = buildProgress20k({ works, findings: [], dspUnclaimedUsd: 0, ledgerAnnualUsd: 12500, ledgerBasis: "Ledger rows." });
  assert.equal(withLedger.distanceUsd, 7500);
  assert.equal(withLedger.pct, 63);
  assert.equal(withLedger.reached, false);
  const done = buildProgress20k({ works: [], findings: [], dspUnclaimedUsd: 0, ledgerAnnualUsd: 21000 });
  assert.equal(done.reached, true);
  assert.equal(done.distanceUsd, 0);
});

test("EPK from spine seam: works plus metrics that always carry source and refresh date", async () => {
  const { buildEpkSpineInput } = await import("../lib/spine/epk");
  const works = buildSpineWorks([track()], [split()]);
  const input = buildEpkSpineInput({
    works,
    dsp: [{ track_id: "t1", platform: "spotify", stream_count: 5000, estimated_royalties: 20, unclaimed_royalties: 0, last_synced_at: "2026-10-21T00:00:00Z" }],
  });
  assert.equal(input.works.length, 1);
  assert.equal(input.works[0].iswc, "T123456789");
  assert.ok(input.verifiedMetrics.length >= 1);
  assert.ok(input.verifiedMetrics.every((m) => m.source.length > 0 && m.refreshDate === "2026-10-21"));
  const bare = buildEpkSpineInput({ works, dsp: [] });
  assert.equal(bare.verifiedMetrics.length, 0, "no sync data means no metrics, never invented ones");
});

test("type registry: artist_kind model, ordered subtypes, operator is an overlay not a kind", async () => {
  const reg = await import("../lib/spine/type-registry");
  assert.deepEqual([...reg.ARTIST_KINDS], ["musician", "comedian", "actor", "other_creator"]);
  assert.ok(!(reg.ARTIST_KINDS as readonly string[]).includes("operator"));
  assert.equal(reg.asArtistKind("operator"), "musician", "operator never lands in the kind field");
  assert.equal(reg.asOperatorRole("label"), "label");
  assert.equal(reg.asOperatorRole("bogus"), "self");
  // Ordered array: first element is primary, order preserved, dupes dropped.
  const subs = reg.asMusicSubtypes(["producer", "dj", "producer", "bogus"]);
  assert.deepEqual(subs, ["producer", "dj"]);
  const profile = reg.typeProfileFromRow({
    artist_kind: "musician", music_subtypes: ["dj", "producer"], also_kinds: ["actor"],
    operator_role: "manager", type_source: "quiz", type_confidence: 0.8,
  });
  assert.equal(profile.primarySubtype, "dj");
  assert.deepEqual(profile.alsoKinds, ["actor"]);
  assert.equal(profile.operatorRole, "manager");
});

test("type registry: detection is suggestion only and history is append only", async () => {
  const reg = await import("../lib/spine/type-registry");
  const before = reg.typeProfileFromRow({ artist_kind: "musician", music_subtypes: ["recording_artist"] });
  const suggestion = reg.suggestSubtypeFromSignals({ beatsListed: 5 });
  assert.ok(suggestion);
  assert.equal(suggestion.subtype, "producer");
  assert.ok(suggestion.chipText.length > 0);
  // Suggesting changed nothing: the profile object is untouched.
  assert.deepEqual(before.musicSubtypes, ["recording_artist"]);
  assert.equal(reg.suggestSubtypeFromSignals({ beatsListed: 1 }), null);
  // Only a confirmed tap produces a write shape, logged as inferred_confirmed.
  const write = reg.confirmedSuggestionEntry(suggestion, before, "2026-10-23T00:00:00Z");
  assert.equal(write.source, "inferred_confirmed");
  assert.equal(write.musicSubtypes[0], "producer");
  assert.equal(write.historyEntry.source, "inferred_confirmed");
  const h1 = reg.appendTypeHistory([], write.historyEntry);
  const h2 = reg.appendTypeHistory(h1, { ...write.historyEntry, note: "second" });
  assert.equal(h1.length, 1);
  assert.equal(h2.length, 2);
  assert.equal(h2[0].note, write.historyEntry.note, "append only: earlier entries never rewritten");
});

test("migrations 036 to 039 exist and are service role only", () => {
  const dir = join(process.cwd(), "supabase/migrations");
  const files = readdirSync(dir);
  for (const prefix of ["036_", "037_", "038_", "039_"]) {
    const f = files.find((x) => x.startsWith(prefix));
    assert.ok(f, `missing migration ${prefix}`);
    const sql = readFileSync(join(dir, f), "utf8").toLowerCase();
    assert.ok(sql.includes("enable row level security"));
    assert.ok(sql.includes("if not exists") || sql.includes("if exists"));
  }
});
