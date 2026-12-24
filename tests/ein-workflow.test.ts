import test from "node:test";
import assert from "node:assert/strict";
import { EIN_QUESTIONS, irsWindow, nextEinStep, type EinAnswers } from "../lib/register-business/ein-workflow";

test("asks one question at a time, in order, and never for an SSN", () => {
  const first = nextEinStep({});
  assert.equal(first.status === "ask" && first.key, "entityType");
  const second = nextEinStep({ entityType: "LLC" });
  assert.equal(second.status === "ask" && second.key, "stateRegistered");
  const sole = nextEinStep({ entityType: "Sole proprietor" });
  assert.equal(sole.status === "ask" && sole.key, "einToday", "a sole proprietor is not asked about state registration");
  assert.ok(!EIN_QUESTIONS.some((q) => /ssn|itin|social security/i.test(q.key + q.ask)));
});

test("stops for an unregistered LLC or a second EIN today, and re-asks an unclear yes/no", () => {
  assert.equal(nextEinStep({ entityType: "LLC", stateRegistered: "No" }).status, "stop");
  assert.equal(nextEinStep({ entityType: "Sole proprietor", einToday: "yes" }).status, "stop");
  const unsure = nextEinStep({ entityType: "LLC", stateRegistered: "not sure" });
  assert.equal(unsure.status === "ask" && unsure.key, "stateRegistered");
});

test("a full set of answers reaches the review gate; a tax ID is refused", () => {
  const all: EinAnswers = Object.fromEntries(EIN_QUESTIONS.map((q) => [q.key, "x"]));
  Object.assign(all, { entityType: "LLC", stateRegistered: "yes", einToday: "no", tradeName: "" });
  const done = nextEinStep(all);
  assert.equal(done.status, "review");
  assert.ok(done.status === "review" && /you type it on IRS\.gov/.test(done.answerSheet));
  assert.equal(nextEinStep({ ...all, legalName: "123-45-6789" }).status, "refused");
});

test("IRS hours are read in Eastern Time, including the late-night carry-over and the planned outage", () => {
  const open = (iso: string) => irsWindow(new Date(iso)).open;
  assert.equal(open("2026-12-23T15:00:00Z"), true); // Wed 10am ET
  assert.equal(open("2026-12-24T05:30:00Z"), true); // Thu 12:30am ET, still Wednesday's window
  assert.equal(open("2026-12-24T07:00:00Z"), false); // Thu 2am ET
  assert.equal(open("2026-12-20T17:00:00Z"), false); // Sun noon ET
  assert.equal(open("2026-12-30T15:00:00Z"), false); // planned outage
  assert.match(irsWindow(new Date("2026-12-23T15:00:00Z")).note, /planned outage Dec 29/);
});
