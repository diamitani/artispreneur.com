import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { LLC_STATES, llcState, llcFeeLabel } from "../lib/llc/states";

test("covers 50 states plus DC with unique codes", () => {
  assert.equal(LLC_STATES.length, 51);
  assert.equal(new Set(LLC_STATES.map((s) => s.code)).size, 51);
  assert.ok(llcState("dc") && llcState("New York") && llcState("north-dakota"));
});

test("every row points at https portals and has a sub-skill", () => {
  for (const s of LLC_STATES) {
    assert.match(s.portalUrl, /^https?:\/\//, s.code);
    assert.match(s.infoUrl, /^https?:\/\//, s.code);
    assert.ok(["online", "online_upload", "mail_only"].includes(s.mode), s.code);
    const p = `agents/skills/create-llc/states/${s.code.toLowerCase()}/SKILL.md`;
    assert.ok(existsSync(p), p);
    const md = readFileSync(p, "utf8");
    assert.ok(md.includes(s.portalUrl) && /Stop before submit and before any payment/.test(md), s.code);
  }
});

test("fees are numbers or honestly unknown", () => {
  for (const s of LLC_STATES) assert.ok(s.feeUsd === null || (s.feeUsd > 0 && s.feeUsd < 1000), s.code);
  assert.equal(llcFeeLabel(llcState("IL")!), "$150");
  assert.equal(llcFeeLabel(llcState("SC")!), "Verify on the state site");
});

import { buildPlan } from "../lib/royalties/runner/plan";

test("llc_formation plan targets the state's portal and stops before payment and submit", () => {
  const plan = buildPlan({
    userId: "u1",
    destination: "state-sos",
    purpose: "llc_formation",
    profile: { legalFirstName: "A", legalLastName: "B", email: "a@b.co", phone: "5551234567", addressLine1: "1 Main", city: "Chicago", region: "IL", postalCode: "60601" },
    llc: { state: "Illinois", name: "Test Music LLC" },
  });
  assert.equal(plan.steps[0].op, "goto");
  assert.equal((plan.steps[0] as { url: string }).url, llcState("IL")!.portalUrl);
  const ops = plan.steps.map((s) => (s.op === "pause" ? `pause:${s.reason}` : s.op));
  assert.ok(ops.indexOf("pause:payment") > -1 && ops.indexOf("pause:payment") < ops.indexOf("submit"));
  assert.ok(plan.review.some((r) => r.field === "LLC name" && r.value === "Test Music LLC"));
  assert.equal(plan.template.verified, false);
  assert.throws(() => buildPlan({ userId: "u1", destination: "state-sos", purpose: "llc_formation", profile: {}, llc: { state: "Atlantis", name: "x" } }), /llc_state_required/);
  assert.throws(() => buildPlan({ userId: "u1", destination: "bmi", purpose: "llc_formation", profile: {}, llc: { state: "IL", name: "x" } }), /llc_needs_state_destination|tax_id_required/);
});
