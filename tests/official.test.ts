import test from "node:test";
import assert from "node:assert/strict";
import {
  EIN_PREP,
  STEPS,
  PARTNERS,
  STEP_IDS,
  getPartner,
  goHref,
  irsEinStatus,
  isValidEmail,
  isValidJourneyId,
  journeyProgress,
  orderedSteps,
  resolvePartnerUrl,
} from "../lib/official/journey";

// Eastern Daylight Time in October = UTC-4.
const et = (iso: string) => new Date(`${iso}-04:00`);

test("IRS hours: weekday daytime is open", () => {
  assert.equal(irsEinStatus(et("2026-10-07T10:00:00")).open, true); // Wednesday
});

test("IRS hours: weekday window runs past midnight until 1 a.m.", () => {
  assert.equal(irsEinStatus(et("2026-10-08T00:30:00")).open, true); // Thu 12:30 a.m. (Wed window)
  assert.equal(irsEinStatus(et("2026-10-08T01:30:00")).open, false); // Thu 1:30 a.m.
  assert.match(irsEinStatus(et("2026-10-08T01:30:00")).message, /Opens today at 6 a\.m\./);
});

test("IRS hours: Friday's window covers early Saturday; Saturday closes at 9 p.m.", () => {
  assert.equal(irsEinStatus(et("2026-10-10T00:30:00")).open, true); // Sat 12:30 a.m.
  assert.equal(irsEinStatus(et("2026-10-10T20:59:00")).open, true);
  const sat = irsEinStatus(et("2026-10-10T21:30:00"));
  assert.equal(sat.open, false);
  assert.match(sat.message, /Opens tomorrow at 6 p\.m\./);
});

test("IRS hours: Sunday opens at 6 p.m.; Monday 12:30 a.m. is closed", () => {
  assert.equal(irsEinStatus(et("2026-10-11T12:00:00")).open, false);
  assert.equal(irsEinStatus(et("2026-10-11T18:00:00")).open, true);
  assert.equal(irsEinStatus(et("2026-10-12T00:30:00")).open, false);
});

test("LLC path forms the company before the EIN (IRS rule); sole prop starts with the EIN", () => {
  assert.deepEqual(orderedSteps("company").map((s) => s.id), ["entity", "ein", "bank", "pro", "claim"]);
  assert.equal(orderedSteps("sole-prop")[0].id, "ein");
});

test("optional LLC never blocks a sole proprietor from being fully official", () => {
  const all = new Set(["ein", "bank", "pro", "claim"] as const);
  const p = journeyProgress("sole-prop", all);
  assert.equal(p.done, p.total);
  assert.equal(p.percent, 100);
  assert.equal(p.next, "entity");
  assert.equal(journeyProgress("company", all).done, 4);
  assert.equal(journeyProgress("company", all).total, 5);
});

test("every partner has a unique id, a known step and an https url", () => {
  assert.equal(new Set(PARTNERS.map((p) => p.id)).size, PARTNERS.length);
  for (const p of PARTNERS) {
    assert.ok(STEP_IDS.includes(p.step), p.id);
    assert.match(p.url, /^https:\/\//, p.id);
    if (p.affiliateEnv) assert.equal(p.kind, "partner", `${p.id}: only private partners may carry referral links`);
  }
  for (const step of STEP_IDS) assert.ok(PARTNERS.some((p) => p.step === step), `no links for ${step}`);
});

test("EIN link goes to the official IRS application and can never be overridden", () => {
  const irs = getPartner("irs-ein")!;
  assert.match(irs.url, /^https:\/\/sa\.www4\.irs\.gov\//);
  assert.equal(resolvePartnerUrl(irs, { AFFILIATE_URL_IRS: "https://evil.example" }), irs.url);
});

test("referral URL applies only when it is https", () => {
  const rl = getPartner("rocketlawyer")!;
  assert.equal(resolvePartnerUrl(rl, {}), rl.url);
  assert.equal(resolvePartnerUrl(rl, { AFFILIATE_URL_ROCKETLAWYER: "https://rl.example/ref?id=1" }), "https://rl.example/ref?id=1");
  assert.equal(resolvePartnerUrl(rl, { AFFILIATE_URL_ROCKETLAWYER: "javascript:alert(1)" }), rl.url);
});

test("tracked links and input validation", () => {
  assert.equal(goHref("bmi"), "/go/bmi");
  assert.equal(goHref("bmi", "abc12345-x"), "/go/bmi?j=abc12345-x");
  assert.ok(isValidJourneyId("3f2b8c1e-1111-4a4a-9b9b-123456789abc"));
  assert.ok(!isValidJourneyId("short"));
  assert.ok(!isValidJourneyId("../../etc/passwd"));
  assert.ok(isValidEmail("artist@example.com"));
  assert.ok(!isValidEmail("not-an-email"));
});


test("official checklist avoids categorical liability, identity and employment promises", () => {
  assert.match(STEPS.entity.summary, /does not remove every personal liability/);
  assert.match(STEPS.entity.cost, /current filing fee/);
  assert.match(STEPS.ein.summary, /does not replace your SSN on every/);
  assert.match(STEPS.bank.cost, /current fees/);
  assert.match(EIN_PREP.find((q) => q.q.startsWith("Employees"))!.tip, /Per-project payment alone does not decide/);
});

test("society and registration guidance does not promise free or universal collection", () => {
  assert.match(STEPS.pro.cost, /current fees/);
  assert.doesNotMatch(STEPS.pro.cost, /Free/);
  assert.match(STEPS.claim.summary, /cannot guarantee every royalty/);
  for (const id of ["bmi", "ascap"]) assert.match(getPartner(id)!.blurb, /fees and terms/);
});
