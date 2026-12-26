/** Finish-setup checklist shown after sign-up on /intake. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { allIntakeAskedAnswered, isIntakeComplete } from "../lib/intake";
import {
  WIZARD_FIELDS,
  answersFromOrdered,
  buildChecklist,
  goalTask,
  orderedFromAnswers,
} from "../lib/intake-checklist";

const basics = {
  artistName: "Cedar Vale",
  genre: "R&B",
  careerStage: "Releasing independently",
  primaryGoal: "Get booked",
};

test("the four basics are exactly what a complete profile needs", () => {
  assert.equal(isIntakeComplete({ ...basics }), true);
  const ordered = orderedFromAnswers(basics);
  assert.equal(allIntakeAskedAnswered(ordered), true);
  assert.equal(allIntakeAskedAnswered(orderedFromAnswers({ ...basics, primaryGoal: "" })), false);
});

test("ordered and keyed answers round-trip in wizard slot order", () => {
  const all = { ...basics, city: "Chicago", proStatus: "No", epkStatus: "Yes", bottleneck: "Time" };
  const ordered = orderedFromAnswers(all);
  assert.equal(ordered.length, WIZARD_FIELDS.length);
  assert.equal(ordered[0], "Cedar Vale");
  assert.equal(ordered[6], "Get booked");
  assert.deepEqual(answersFromOrdered(ordered), all);
});

test("EIN setup comes first, then the #1 goal task, and every task links to a real page", () => {
  for (const [goal, href] of [
    ["Get booked", "/services/booking-outreach"],
    ["Press & playlist coverage", "/services/playlist-outreach"],
    ["Collect my royalties", "/services/register-with-pro"],
    ["Grow my audience", "/services/release-music-with-dsp"],
    ["Open a studio", "/app/rostr"],
  ]) {
    const { tasks } = buildChecklist({ ...basics, primaryGoal: goal });
    assert.equal(tasks[0].href, "/register-business");
    assert.equal(tasks[1].href, href);
    for (const t of tasks) assert.match(t.href, /^\//);
    assert.equal(new Set(tasks.map((t) => t.id)).size, tasks.length, "task ids are unique");
  }
});

test("booking task uses the artist's city only when they gave one", () => {
  assert.equal(goalTask(basics).title, "Pitch venues near you");
  assert.equal(goalTask({ ...basics, city: "Chicago" }).title, "Pitch venues near Chicago");
});

test("answers drop tasks the artist no longer needs", () => {
  const before = buildChecklist(basics).tasks.map((t) => t.id);
  assert.ok(before.includes("pro-register"));
  assert.ok(before.includes("epk-build"));
  const after = buildChecklist({ ...basics, proStatus: "Yes", epkStatus: "Yes" }).tasks.map((t) => t.id);
  assert.ok(!after.includes("pro-register"));
  assert.ok(!after.includes("epk-build"));
  // Royalties goal already is the PRO task: never listed twice.
  const royalties = buildChecklist({ ...basics, primaryGoal: "Collect my royalties" }).tasks;
  assert.equal(royalties.filter((t) => t.href === "/services/register-with-pro").length, 1);
});

test("quick questions cover the fields the basics skip", () => {
  const fields = buildChecklist(basics).questions.map((q) => q.field).sort();
  assert.deepEqual(fields, ["bottleneck", "city", "epkStatus", "proStatus"]);
});
