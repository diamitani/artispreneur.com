import test from "node:test";
import assert from "node:assert/strict";
import { diagnose, outcome, requiredMultiplier, shares, shortfall, stage, totalMultiplier, wholeness } from "../lib/one-must-act";

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test("a fraction shortchanges the same multiplier (0.99 × 2 = 1.98 < 2)", () => {
  close(outcome(0.99, [{ name: "partner", factor: 2 }]), 1.98);
  close(outcome(1, [{ name: "partner", factor: 2 }]), 2);
  close(shortfall(0.99, [{ name: "team", factor: 100 }]), 1);
  close(shortfall(0.7, [{ name: "team", factor: 100 }]), 30);
});

test("1 × 1 = 1, a weak multiplier shrinks, a zero erases", () => {
  assert.equal(totalMultiplier([]), 1);
  assert.equal(outcome(1, [{ name: "drag", factor: 0.5 }]), 0.5);
  assert.equal(outcome(1, [{ name: "great", factor: 10 }, { name: "missing", factor: 0 }]), 0);
});

test("shares: you + 1 partner carry 50 each, you + 2 carry about 33", () => {
  assert.deepEqual(shares(1), { members: 2, each: 50 });
  close(shares(2).each, 100 / 3);
});

test("required multiplier rises when you are not whole", () => {
  assert.equal(requiredMultiplier(1), 100);
  close(requiredMultiplier(0.99), 100 / 0.99);
  assert.equal(requiredMultiplier(0), Infinity);
});

test("stage and diagnosis follow the laws", () => {
  const foundation = [{ item: "product works", done: true }, { item: "first customer", done: false }];
  assert.equal(wholeness(foundation), 0.5);
  assert.equal(stage(0.5, 80), "0");
  assert.equal(stage(1, 99, 100, 99), "100");
  const d = diagnose({ foundation, multipliers: [{ name: "agency", factor: 0.8 }], goalIsDefinite: false });
  assert.equal(d.reached, false);
  assert.equal(d.causes.length, 3);
  assert.match(d.causes.join(" "), /not definite|first customer|agency/);
});
