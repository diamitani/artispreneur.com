import test from "node:test";
import assert from "node:assert/strict";
import {
  SubmissionCreateSchema,
  SubmissionUpdateSchema,
  daysUntil,
  formatFee,
  submissionFromRow,
  submissionRowFromInput,
  upcomingDeadlines,
  type ArtistSubmission,
} from "../lib/submissions";

const TODAY = new Date("2026-10-07T15:00:00Z");

function sub(id: string, status: ArtistSubmission["status"], deadline: string | null): ArtistSubmission {
  return { id, title: id, kind: "festival", url: null, deadline, fee: null, status, submittedAt: null, notes: null, updatedAt: "" };
}

test("create applies defaults and turns a dollar fee into cents", () => {
  const parsed = SubmissionCreateSchema.parse({ title: "  SXSW showcase  ", fee: "$25.50", deadline: "2026-11-01" });
  assert.equal(parsed.title, "SXSW showcase");
  assert.equal(parsed.kind, "other");
  assert.equal(parsed.status, "idea");
  assert.equal(parsed.fee, 2550);
  const row = submissionRowFromInput(parsed);
  assert.equal(row.fee_cents, 2550);
  assert.equal(row.deadline, "2026-11-01");
});

test("free, blank and bad fees", () => {
  assert.equal(SubmissionCreateSchema.parse({ title: "x", fee: 0 }).fee, 0);
  assert.equal(SubmissionCreateSchema.parse({ title: "x", fee: "" }).fee, null);
  assert.equal(SubmissionCreateSchema.parse({ title: "x" }).fee, undefined);
  assert.equal(SubmissionCreateSchema.safeParse({ title: "x", fee: "lots" }).success, false);
  assert.equal(SubmissionCreateSchema.safeParse({ title: "x", fee: -5 }).success, false);
});

test("a partial update never wipes fields it didn't send", () => {
  const parsed = SubmissionUpdateSchema.parse({ status: "preparing" });
  assert.deepEqual(submissionRowFromInput(parsed), { status: "preparing" });
});

test("marking submitted stamps the time", () => {
  const row = submissionRowFromInput({ status: "submitted" }, TODAY);
  assert.equal(row.status, "submitted");
  assert.equal(row.submitted_at, TODAY.toISOString());
});

test("rows map back with dollars and safe fallbacks", () => {
  const s = submissionFromRow({ id: 1, title: "Grant", kind: "nonsense", status: "weird", fee_cents: 1250, deadline: "2026-12-01", updated_at: "x" });
  assert.equal(s.kind, "other");
  assert.equal(s.status, "idea");
  assert.equal(s.fee, 12.5);
  assert.equal(formatFee(s.fee), "$12.50");
  assert.equal(formatFee(0), "Free");
  assert.equal(formatFee(null), "Fee unknown");
});

test("deadline math counts whole days from today", () => {
  assert.equal(daysUntil("2026-10-07", TODAY), 0);
  assert.equal(daysUntil("2026-10-08", TODAY), 1);
  assert.equal(daysUntil("2026-10-01", TODAY), -6);
  assert.equal(daysUntil(null, TODAY), null);
});

test("upcoming deadlines: open items due within 14 days, soonest first", () => {
  const list = upcomingDeadlines(
    [
      sub("later", "idea", "2026-10-20"),
      sub("soon", "preparing", "2026-10-09"),
      sub("today", "idea", "2026-10-07"),
      sub("too-far", "idea", "2026-12-01"),
      sub("missed", "idea", "2026-10-01"),
      sub("done", "submitted", "2026-10-08"),
      sub("no-date", "idea", null),
    ],
    TODAY,
  );
  assert.deepEqual(list.map((s) => s.id), ["today", "soon", "later"]);
});
