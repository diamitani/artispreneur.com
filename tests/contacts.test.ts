import test from "node:test";
import assert from "node:assert/strict";
import {
  ContactCreateSchema,
  ContactUpdateSchema,
  contactFromRow,
  isFollowUpDue,
  rowFromInput,
} from "../lib/contacts";

test("create: name is required and blanks become null", () => {
  assert.equal(ContactCreateSchema.safeParse({ name: "   " }).success, false);
  const ok = ContactCreateSchema.parse({ name: " Jane Booker ", email: "", url: "", notes: "", nextFollowUp: "" });
  assert.equal(ok.name, "Jane Booker");
  assert.equal(ok.email, null);
  assert.equal(ok.nextFollowUp, null);
  assert.equal(ok.role, "other");
  assert.equal(ok.stage, "to_contact");
});

test("create: rejects unknown role/stage and bad dates", () => {
  assert.equal(ContactCreateSchema.safeParse({ name: "A", role: "ceo" }).success, false);
  assert.equal(ContactCreateSchema.safeParse({ name: "A", stage: "closed" }).success, false);
  assert.equal(ContactCreateSchema.safeParse({ name: "A", nextFollowUp: "tomorrow" }).success, false);
});

test("update: only sent fields reach the row; pitched stamps last_contacted_at", () => {
  const now = new Date("2026-10-04T12:00:00Z");
  const parsed = ContactUpdateSchema.parse({ stage: "pitched" });
  assert.deepEqual(rowFromInput(parsed, now), { stage: "pitched", last_contacted_at: now.toISOString() });
  assert.deepEqual(rowFromInput(ContactUpdateSchema.parse({ notes: "hi" }), now), { notes: "hi" });
  assert.deepEqual(rowFromInput(ContactUpdateSchema.parse({}), now), {});
});

test("follow-up due only for open contacts on or before today", () => {
  const today = new Date("2026-10-04T08:00:00Z");
  assert.equal(isFollowUpDue({ nextFollowUp: "2026-10-04", stage: "pitched" }, today), true);
  assert.equal(isFollowUpDue({ nextFollowUp: "2026-10-01", stage: "to_contact" }, today), true);
  assert.equal(isFollowUpDue({ nextFollowUp: "2026-10-05", stage: "pitched" }, today), false);
  assert.equal(isFollowUpDue({ nextFollowUp: "2026-10-01", stage: "won" }, today), false);
  assert.equal(isFollowUpDue({ nextFollowUp: null, stage: "pitched" }, today), false);
});

test("contactFromRow falls back safely on unexpected DB values", () => {
  const c = contactFromRow({ id: "1", name: "X", role: "weird", stage: "odd", updated_at: "t" });
  assert.equal(c.role, "other");
  assert.equal(c.stage, "to_contact");
});
