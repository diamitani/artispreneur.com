import test from "node:test";
import assert from "node:assert/strict";
import { STATE_OFFICES, OPERATING_AGREEMENT_REQUIRED, getStateOffice, operatingAgreementNote } from "../lib/label/state-offices";
import { FORMATION_STEPS, FORMATION_SERVICES } from "../lib/label/formation";
import {
  buildOperatingAgreement, buildBylaws, buildBoardConsent, validateLlc, validateCorp, documentFilename,
  type LlcInputs, type CorpInputs,
} from "../lib/label/governing-docs";

const llc = (over: Partial<LlcInputs> = {}): LlcInputs => ({
  companyName: "Night Shift Records LLC", state: "Delaware", management: "member", managers: [],
  members: [{ name: "Ava Reyes", percent: 100, contribution: "$2,000 cash" }],
  includeLabelAssets: true, ...over,
});
const corp = (over: Partial<CorpInputs> = {}): CorpInputs => ({
  corporationName: "Night Shift Music, Inc.", state: "Delaware",
  directors: [{ name: "Ava Reyes" }, { name: "Jo Park" }],
  president: "Ava Reyes", secretary: "Jo Park", treasurer: "Ava Reyes",
  authorizedShares: 10_000_000, founders: [{ name: "Ava Reyes", shares: 6_000_000 }, { name: "Jo Park", shares: 4_000_000 }],
  includeTransferRestriction: true, ...over,
});

test("state directory covers 50 states + DC with unique codes and https links", () => {
  assert.equal(STATE_OFFICES.length, 51);
  assert.equal(new Set(STATE_OFFICES.map((s) => s.code)).size, 51);
  for (const s of STATE_OFFICES) assert.match(s.url, /^https:\/\//, s.code);
  assert.equal(getStateOffice("de")?.name, "Delaware");
});

test("states requiring an operating agreement all exist in the directory", () => {
  for (const code of Object.keys(OPERATING_AGREEMENT_REQUIRED)) assert.ok(getStateOffice(code), code);
  assert.match(operatingAgreementNote("NY"), /in writing within 90 days/);
  assert.match(operatingAgreementNote("TX"), /Many states do not require/);
});

test("formation steps point at real generators and partner list is https", () => {
  assert.ok(FORMATION_STEPS.llc.some((s) => s.generates === "operating-agreement"));
  assert.ok(FORMATION_STEPS["c-corp"].some((s) => s.generates === "bylaws"));
  assert.ok(FORMATION_STEPS["c-corp"].some((s) => s.generates === "board-consent"));
  for (const svc of FORMATION_SERVICES) assert.match(svc.url, /^https:\/\//);
  const ids = FORMATION_SERVICES.map((s) => s.id);
  for (const want of ["legalzoom", "rocketlawyer", "every"]) assert.ok(ids.includes(want), want);
});

test("LLC validation: percentages must total 100, manager-managed needs a manager", () => {
  assert.equal(validateLlc(llc()).ok, true);
  const bad = validateLlc(llc({ members: [{ name: "A", percent: 60 }, { name: "B", percent: 30 }] }));
  assert.equal(bad.ok, false);
  assert.match(bad.errors.join(" "), /90%/);
  assert.equal(validateLlc(llc({ management: "manager", managers: [] })).ok, false);
  assert.equal(validateLlc(llc({ companyName: "  " })).ok, false);
});

test("single-member operating agreement uses sole-member language and no major-decisions block", () => {
  const t = buildOperatingAgreement(llc());
  assert.match(t, /Operating Agreement of Night Shift Records LLC/);
  assert.match(t, /Single-Member/);
  assert.match(t, /State of Delaware/);
  assert.doesNotMatch(t, /Major Decisions/);
  assert.match(t, /Schedule B\. Contributed assets/);
  assert.match(t, /not legal advice/i);
});

test("multi-member agreement includes major decisions, first refusal, and percentages totaling 100%", () => {
  const t = buildOperatingAgreement(llc({ members: [{ name: "Ava Reyes", percent: 60 }, { name: "Jo Park", percent: 40 }] }));
  assert.match(t, /Multi-Member/);
  assert.match(t, /Major Decisions/);
  assert.match(t, /Right of first refusal/);
  assert.match(t, /\*\*100%\*\*/);
});

test("manager-managed agreement names the manager and signs for the company", () => {
  const t = buildOperatingAgreement(llc({ management: "manager", managers: ["Jo Park"] }));
  assert.match(t, /Manager-Managed/);
  assert.match(t, /Jo Park/);
  assert.match(t, /by its Manager/);
});

test("article cross-references stay correct with and without the label-assets article", () => {
  for (const withAssets of [true, false]) {
    const t = buildOperatingAgreement(llc({ includeLabelAssets: withAssets }));
    const m = t.match(/dissolved under Article (\d+)/);
    assert.ok(m);
    assert.match(t, new RegExp(`## Article ${m![1]}\\. Dissolution`));
    if (!withAssets) assert.doesNotMatch(t, /subject to Article 7/);
  }
});

test("user text cannot inject headings or control characters into the document", () => {
  const t = buildOperatingAgreement(llc({ companyName: "Evil\n## Article 99. Hacked\u0007 LLC" }));
  assert.doesNotMatch(t, /\n## Article 99/);
  assert.doesNotMatch(t, /\u0007/);
});

test("corp validation catches over-issuance beyond authorized shares", () => {
  assert.equal(validateCorp(corp()).ok, true);
  const v = validateCorp(corp({ authorizedShares: 5_000_000 }));
  assert.equal(v.ok, false);
  assert.match(v.errors.join(" "), /only 5,000,000 are authorized/);
  assert.equal(validateCorp(corp({ directors: [] })).ok, false);
  assert.equal(validateCorp(corp({ founders: [{ name: "A", shares: 1.5 }] })).ok, false);
});

test("bylaws list directors and officers; right of first refusal is optional", () => {
  const withRofr = buildBylaws(corp());
  assert.match(withRofr, /Bylaws of Night Shift Music, Inc\./);
  assert.match(withRofr, /Ava Reyes and Jo Park/);
  assert.match(withRofr, /Right of first refusal/);
  const without = buildBylaws(corp({ includeTransferRestriction: false }));
  assert.doesNotMatch(without, /Right of first refusal/);
  assert.match(without, /5\.4 \*\*Record date/);
  assert.match(without, /Certificate of adoption/);
});

test("board consent totals founder shares and covers EIN, bank, and bylaws adoption", () => {
  const t = buildBoardConsent(corp());
  assert.match(t, /\*\*10,000,000\*\*/);
  assert.match(t, /employer identification number/);
  assert.match(t, /Bylaws presented to the board are adopted/);
  assert.match(t, /83\(b\)/);
});

test("filenames are safe slugs", () => {
  assert.equal(documentFilename("bylaws", "Night Shift Music, Inc."), "night-shift-music-inc-bylaws.md");
  assert.equal(documentFilename("operating-agreement", "!!!"), "company-operating-agreement.md");
});
