import test from "node:test";
import assert from "node:assert/strict";
import { nextEinRow, toRecord } from "../lib/ein/status";
import { buildRoadmap } from "../lib/roadmap";
import { einEntries } from "../lib/royalties/adoption";

test("starting records a date; done keeps the start date and can't be undone by starting again", () => {
  const started = nextEinRow(null, "start", "2026-12-26T00:00:00Z");
  assert.equal(started.status, "started");
  const done = nextEinRow(started, "done", "2026-12-27T00:00:00Z");
  assert.deepEqual([done.status, done.started_at, done.completed_at], ["done", "2026-12-26T00:00:00Z", "2026-12-27T00:00:00Z"]);
  const again = nextEinRow(done, "start", "2026-12-30T00:00:00Z");
  assert.deepEqual([again.status, again.completed_at], ["done", "2026-12-27T00:00:00Z"]);
  assert.equal(toRecord(null).status, "not_started");
});

test("EIN is the first roadmap step until the artist says it is done", () => {
  const facts = { hasProfile: true, trackCount: 0, contractCount: 0, epkCount: 0, hasReadyEpk: false, hasStripeConnect: false };
  assert.equal(buildRoadmap(facts).next?.id, "ein");
  assert.equal(buildRoadmap({ ...facts, einDone: true }).next?.id, "catalog");
});

test("the operator list leaves out deleted accounts", () => {
  const list = einEntries([{ user_id: "a", status: "done", started_at: "x", completed_at: "y" }, { user_id: "gone", status: "started", started_at: "x", completed_at: null }], new Map([["a", "a@x.co"]]));
  assert.equal(list.length, 1);
});
