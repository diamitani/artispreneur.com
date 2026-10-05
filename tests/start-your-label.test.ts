import test from "node:test";
import assert from "node:assert/strict";
import { LABEL_STEPS, progressSummary, recommendStructure, skillHref } from "../lib/label/start-your-label";
import { getSkill } from "../lib/skills/catalog";
import { getCourse } from "../lib/content";

const NO = { otherArtists: false, realLiability: false, steadyIncome: false };

test("solo + low stakes starts as sole proprietor", () => {
  assert.equal(recommendStructure(NO).structure, "sole-prop");
});

test("any single trigger flips the recommendation to LLC", () => {
  for (const key of ["otherArtists", "realLiability", "steadyIncome"] as const) {
    assert.equal(recommendStructure({ ...NO, [key]: true }).structure, "llc", key);
  }
});

test("every step links to a real skill and a real academy lesson", () => {
  for (const s of LABEL_STEPS) {
    if (s.skillSlug) assert.ok(getSkill(s.skillSlug), `missing skill ${s.skillSlug}`);
    if (s.lessonSlug) assert.ok(getCourse(s.lessonSlug), `missing course ${s.lessonSlug}`);
  }
  assert.equal(skillHref("get-ein"), "/app/desks/go?skill=get-ein");
});

test("progress counts only known task keys", () => {
  const total = LABEL_STEPS.reduce((n, s) => n + s.tasks.length, 0);
  assert.deepEqual(progressSummary(new Set()), { done: 0, total, percent: 0 });
  assert.equal(progressSummary(new Set(["name:0", "bogus:9"])).done, 1);
});
