import test from "node:test";
import assert from "node:assert/strict";
import { buildStep, parsePlace, progress } from "../lib/booking/sequence";

test("sequence: three steps with waits, stopped by a reply", () => {
  const now = new Date("2026-12-26T12:00:00Z");
  assert.equal(progress([], "to_contact", now).nextStep, 1);
  const waiting = progress([{ step: 1, sentAt: "2026-12-25T10:00:00Z" }], "pitched", now);
  assert.deepEqual(waiting, { nextStep: 2, dueOn: "2026-12-30", due: false });
  assert.equal(progress([{ step: 1, sentAt: "2026-12-01T10:00:00Z" }], "replied", now).nextStep, null);
  assert.equal(progress([{ step: 3, sentAt: "2026-12-01T10:00:00Z" }], "pitched", now).nextStep, null);
});

test("drafts carry the kit link and one blank for the artist", () => {
  const d = buildStep(1, { artistName: "Nova\r\nBcc: x", venueName: "The Room", epkUrl: "https://www.artispreneur.com/sites/nova" });
  assert.ok(!d.subject.includes("\n"));
  assert.ok(d.body.includes("/sites/nova"));
  assert.ok(/\[Add one line/.test(d.body));
  assert.deepEqual(parsePlace("Chicago, IL"), { city: "Chicago", state: "IL" });
});
