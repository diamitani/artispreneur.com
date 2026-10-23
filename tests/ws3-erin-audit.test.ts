import test from "node:test";
import assert from "node:assert/strict";
import {
  AUDIT_STEPS,
  COLLECTION_ROUTES,
  buildAuditEstimate,
  buildAuditExport,
  buildAuditPreview,
  buildCoverageRoutes,
  buildFreePreviewText,
  buildMismatchChecks,
  buildRecoveryPlan,
  canViewRecoveryPlan,
  deadlineFirst,
  sanitizeAuditAnswers,
  EMPTY_AUDIT_ANSWERS,
  type AuditAnswers,
} from "../lib/activation/audit-gate";

/**
 * WS3 Erin enhancement: royalty-coverage-audit structure.
 * Route completeness, mismatch checks, deadline-first ordering and the
 * estimate honesty rule (no invented dollar figure without artist inputs).
 */

const CORE: AuditAnswers = {
  pro: "none",
  mlc: "no",
  soundexchange: "no",
  worksRegistered: "no",
  splits: "none",
};

test("erin steps: the five audit steps are in Erin order", () => {
  assert.deepEqual(
    AUDIT_STEPS.map((s) => s.id),
    ["identity", "catalog", "routes", "mismatches", "report"],
  );
  assert.deepEqual(
    AUDIT_STEPS.map((s) => s.order),
    [1, 2, 3, 4, 5],
  );
});

test("erin routes: all seven collection routes are present, in order", () => {
  assert.equal(COLLECTION_ROUTES.length, 7);
  assert.deepEqual(
    COLLECTION_ROUTES.map((r) => r.id),
    ["ascap", "bmi_songview", "mlc", "soundexchange", "afm_sag_aftra", "ppl", "prs"],
  );
  assert.deepEqual(
    COLLECTION_ROUTES.map((r) => r.name),
    ["ASCAP", "BMI (via Songview)", "The MLC", "SoundExchange", "AFM & SAG-AFTRA Fund", "PPL", "PRS"],
  );
  const routes = buildCoverageRoutes({ ...EMPTY_AUDIT_ANSWERS });
  assert.equal(routes.length, 7);
  assert.ok(routes.every((r) => r.status === "unchecked" && r.gap === false));
});

test("erin routes: status comes from the artist answers, registered / not registered / not sure", () => {
  const routes = buildCoverageRoutes({
    ...CORE,
    pro: "ascap",
    afmSagAftra: "registered",
    ppl: "not_registered",
    prs: "unsure",
  });
  const byId = Object.fromEntries(routes.map((r) => [r.id, r.status]));
  assert.deepEqual(byId, {
    ascap: "registered", // derived from pro = ascap
    bmi_songview: "unchecked", // not the artist's PRO and not answered separately
    mlc: "not_registered", // derived from mlc = no
    soundexchange: "not_registered", // derived from soundexchange = no
    afm_sag_aftra: "registered",
    ppl: "not_registered",
    prs: "unsure",
  });
  assert.deepEqual(
    routes.filter((r) => r.gap).map((r) => r.id),
    ["mlc", "soundexchange", "ppl"],
  );
  // BMI derives the same way when BMI is the chosen PRO.
  const bmi = buildCoverageRoutes({ ...CORE, pro: "bmi" });
  assert.equal(bmi.find((r) => r.id === "bmi_songview")?.status, "registered");
  assert.equal(bmi.find((r) => r.id === "ascap")?.status, "unchecked");
  // An unsure PRO reads as not sure on both PRO routes, never as a guess.
  const unsure = buildCoverageRoutes({ ...CORE, pro: "unsure" });
  assert.equal(unsure.find((r) => r.id === "ascap")?.status, "unsure");
  assert.equal(unsure.find((r) => r.id === "bmi_songview")?.status, "unsure");
});

test("erin routes: SoundExchange and the PRO routes are flagged time sensitive, with no invented deadline dates", () => {
  const flagged = COLLECTION_ROUTES.filter((r) => r.timeSensitive).map((r) => r.id);
  assert.deepEqual(flagged, ["ascap", "bmi_songview", "soundexchange"]);
  for (const r of COLLECTION_ROUTES) {
    assert.doesNotMatch(r.timeNote, /\b\d{4}\b|\b\d+\s*(day|week|month|year)s?\b/i);
  }
  const previewText = buildFreePreviewText(CORE);
  assert.match(previewText, /time sensitive/i);
  assert.match(previewText, /self-reported checks/);
  assert.match(previewText, /No live registry lookups were run/);
});

test("erin mismatches: split shares that do not sum to 100 are flagged, sums of 100 are clear", () => {
  const bad = buildMismatchChecks({ ...CORE, splitShares: [50, 40] });
  const splitBad = bad.find((m) => m.id === "split_sum");
  assert.equal(splitBad?.status, "flagged");
  assert.match(splitBad!.finding, /90, not 100/);

  const badText = buildMismatchChecks({ ...CORE, splitSharesText: "60, 30" });
  assert.equal(badText.find((m) => m.id === "split_sum")?.status, "flagged");

  const badWork = buildMismatchChecks({
    ...CORE,
    catalogWorks: [{ title: "Half Song", writers: ["A", "B"], shares: [50, 30], isrc: "USABC2600001", iswc: "T123456789" }],
  });
  const splitWork = badWork.find((m) => m.id === "split_sum");
  assert.equal(splitWork?.status, "flagged");
  assert.match(splitWork!.finding, /Half Song/);
  assert.match(splitWork!.finding, /80, not 100/);

  const good = buildMismatchChecks({ ...CORE, splitShares: [50, 50] });
  assert.equal(good.find((m) => m.id === "split_sum")?.status, "clear");

  const none = buildMismatchChecks({ ...CORE });
  assert.equal(none.find((m) => m.id === "split_sum")?.status, "unchecked");

  const solo = buildMismatchChecks({ ...CORE, splits: "solo" });
  assert.equal(solo.find((m) => m.id === "split_sum")?.status, "clear");
});

test("erin mismatches: writer name differences and missing ID codes are flagged from self reports", () => {
  const names = buildMismatchChecks({ ...CORE, writerNamesDiffer: "yes" });
  assert.equal(names.find((m) => m.id === "writer_names")?.status, "flagged");

  const variants = buildMismatchChecks({ ...CORE, writerNamesText: "Nova Reign, N. Reign" });
  assert.equal(variants.find((m) => m.id === "writer_names")?.status, "flagged");

  const sameName = buildMismatchChecks({ ...CORE, writerNamesDiffer: "no" });
  assert.equal(sameName.find((m) => m.id === "writer_names")?.status, "clear");

  const missingFromCatalog = buildMismatchChecks({
    ...CORE,
    catalogWorks: [{ title: "No Codes", writers: [], shares: [], isrc: "", iswc: "" }],
  });
  assert.equal(missingFromCatalog.find((m) => m.id === "id_codes")?.status, "flagged");

  const missingSelfReport = buildMismatchChecks({ ...CORE, idCodesMissing: "yes" });
  assert.equal(missingSelfReport.find((m) => m.id === "id_codes")?.status, "flagged");

  const coded = buildMismatchChecks({
    ...CORE,
    catalogWorks: [{ title: "Coded", writers: [], shares: [], isrc: "USABC2600001", iswc: "T123456789" }],
  });
  assert.equal(coded.find((m) => m.id === "id_codes")?.status, "clear");
});

test("erin plan: recovery plan is ordered deadline cases first", () => {
  const plan = buildRecoveryPlan({
    ...CORE,
    pro: "none",
    afmSagAftra: "not_registered",
    ppl: "not_registered",
    prs: "not_registered",
    writerNamesDiffer: "yes",
    catalogText: "One Song | Co Writer | USABC2600001",
  });
  assert.ok(plan.length >= 5);
  const firstNonSensitive = plan.findIndex((i) => !i.timeSensitive);
  const lastSensitive = plan.map((i) => i.timeSensitive).lastIndexOf(true);
  assert.ok(firstNonSensitive === -1 || lastSensitive < firstNonSensitive, "every time sensitive item precedes every other item");
  const titles = plan.map((i) => i.title);
  assert.ok(titles.indexOf("SoundExchange") < titles.indexOf("The MLC"), "SoundExchange deadline case before The MLC");
  assert.ok(titles.indexOf("SoundExchange") < titles.indexOf("PPL"), "SoundExchange deadline case before PPL");
  // deadlineFirst helper keeps the same guarantee on route lists.
  const ordered = deadlineFirst(buildCoverageRoutes(CORE));
  assert.deepEqual(
    ordered.slice(0, 3).map((r) => r.timeSensitive),
    [true, true, true],
  );
});

test("erin plan: the paid export prints the plan deadline cases first", () => {
  const text = buildAuditExport(
    { ...CORE, afmSagAftra: "not_registered", ppl: "not_registered", prs: "unsure" },
    "Nova Reign",
  );
  assert.ok(text);
  const planStart = text!.indexOf("Recovery plan, deadline cases first");
  assert.ok(planStart > -1);
  const planText = text!.slice(planStart);
  assert.ok(planText.indexOf("SoundExchange") > -1);
  assert.ok(planText.indexOf("SoundExchange") < planText.indexOf("The MLC"));
  assert.ok(planText.indexOf("SoundExchange") < planText.indexOf("PPL"));
  assert.match(text!, /self-reported checks/);
  assert.match(text!, /No live registry lookups were run/);
});

test("erin estimate: free preview contains no invented dollar figure when no inputs are given", () => {
  const estimate = buildAuditEstimate({ ...EMPTY_AUDIT_ANSWERS });
  assert.equal(estimate.amountUsd, null);
  assert.doesNotMatch(estimate.text, /\$|USD|\d/);
  assert.match(estimate.text, /needs your catalog numbers/);

  const previewText = buildFreePreviewText({ ...CORE });
  assert.doesNotMatch(previewText, /\$/);
  assert.match(previewText, /needs your catalog numbers/);

  const preview = buildAuditPreview({ ...CORE });
  assert.equal(preview.estimate.amountUsd, null);
  assert.doesNotMatch(JSON.stringify(preview.estimate), /\$/);
});

test("erin estimate: a figure appears only when computed from numbers the artist entered", () => {
  const playsOnly = buildAuditEstimate({ ...EMPTY_AUDIT_ANSWERS, estimatePlays: 10000 });
  assert.equal(playsOnly.amountUsd, null);
  assert.doesNotMatch(playsOnly.text, /\$/);

  const rateOnly = buildAuditEstimate({ ...EMPTY_AUDIT_ANSWERS, estimateRatePerPlayUsd: 0.004 });
  assert.equal(rateOnly.amountUsd, null);

  const both = buildAuditEstimate({ ...EMPTY_AUDIT_ANSWERS, estimatePlays: 10000, estimateRatePerPlayUsd: 0.004 });
  assert.equal(both.amountUsd, 40); // 10,000 plays at 0.004 per play, both entered by the artist
  assert.match(both.text, /\$40/);
  assert.match(both.text, /10,000 plays/);
  assert.match(both.text, /numbers you entered/);
});

test("erin gate: recovery plan sits behind the same paid gate as the export", () => {
  assert.equal(canViewRecoveryPlan("free", CORE), false);
  assert.equal(canViewRecoveryPlan("all_access", CORE), true);
  assert.equal(canViewRecoveryPlan("label", CORE), true);
  assert.equal(canViewRecoveryPlan("all_access", { ...EMPTY_AUDIT_ANSWERS }), false);
});

test("erin answers: sanitize keeps Erin fields and drops junk", () => {
  const clean = sanitizeAuditAnswers({
    pro: "bmi",
    legalName: "  Nova Reign  ",
    afmSagAftra: "registered",
    ppl: "spotify",
    splitShares: [50, "junk", 50],
    writerNamesText: "Nova Reign, N. Reign",
    estimatePlays: "10000",
    estimateRatePerPlayUsd: -1,
    catalogWorks: [{ title: " Song ", writers: ["A"], shares: [100], isrc: "USABC2600001", iswc: "" }, { title: "" }],
  });
  assert.equal(clean.legalName, "Nova Reign");
  assert.equal(clean.afmSagAftra, "registered");
  assert.equal(clean.ppl, "");
  assert.deepEqual(clean.splitShares, [50, 50]);
  assert.equal(clean.estimatePlays, 10000);
  assert.equal(clean.estimateRatePerPlayUsd, null);
  assert.equal(clean.catalogWorks?.length, 1);
  assert.equal(clean.catalogWorks?.[0]?.title, "Song");
  const preview = buildAuditPreview(clean);
  assert.equal(preview.catalog.workCount, 1);
  assert.equal(preview.routes.length, 7);
});
