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
  assert.equal(llcFeeLabel(llcState("IN")!), "Verify on the state site");
});
