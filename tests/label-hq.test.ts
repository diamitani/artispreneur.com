import test from "node:test";
import assert from "node:assert/strict";
import { buildHq, type HqAction } from "../lib/label/hq";
import type { ArtistContact } from "../lib/contacts";

const NOW = new Date("2026-10-06T12:00:00Z");

function contact(id: string, stage: ArtistContact["stage"], nextFollowUp: string | null = null): ArtistContact {
  return { id, name: id, role: "booker", email: null, url: null, stage, notes: null, nextFollowUp, lastContactedAt: null, updatedAt: "2026-10-01T00:00:00Z" };
}

function action(id: string, status: HqAction["status"], createdAt: string): HqAction {
  return { id, summary: `Action ${id}`, app: "gmail", status, createdAt };
}

test("pipeline counts every open stage and leaves out 'not a fit'", () => {
  const v = buildHq({
    contacts: [contact("a", "to_contact"), contact("b", "pitched"), contact("c", "pitched"), contact("d", "won"), contact("e", "dead")],
    actions: [],
  }, NOW);
  assert.deepEqual(v.pipeline.map((p) => [p.stage, p.count]), [["to_contact", 1], ["pitched", 2], ["replied", 0], ["won", 1]]);
  assert.equal(v.totalContacts, 5);
  assert.equal(v.empty, false);
});

test("follow-ups due are open contacts dated today or earlier, oldest first", () => {
  const v = buildHq({
    contacts: [
      contact("later", "pitched", "2026-10-20"),
      contact("today", "pitched", "2026-10-06"),
      contact("overdue", "pitched", "2026-09-30"),
      contact("closed", "won", "2026-09-01"),
      contact("none", "pitched", null),
    ],
    actions: [],
  }, NOW);
  assert.deepEqual(v.followUpsDue.map((c) => c.id), ["overdue", "today"]);
});

test("approvals show only fresh pending actions; activity shows finished ones", () => {
  const v = buildHq({
    contacts: [],
    actions: [
      action("p-new", "pending", "2026-10-06T11:00:00Z"),
      action("p-stale", "pending", "2026-10-04T11:00:00Z"),
      action("done-1", "done", "2026-10-05T10:00:00Z"),
      action("failed-1", "failed", "2026-10-06T09:00:00Z"),
      action("cancelled", "cancelled", "2026-10-06T09:30:00Z"),
      action("old-done", "done", "2026-08-01T10:00:00Z"),
    ],
  }, NOW);
  assert.deepEqual(v.pendingApprovals.map((a) => a.id), ["p-new"]);
  assert.deepEqual(v.recentActivity.map((a) => a.id), ["failed-1", "done-1", "old-done"]);
  assert.equal(v.completedActionsLast30Days, 1);
});

test("a brand new artist gets the empty starter view", () => {
  const v = buildHq({ contacts: [], actions: [] }, NOW);
  assert.equal(v.empty, true);
  assert.equal(v.followUpsDue.length, 0);
});

test("deadlines coming up come from open submissions", () => {
  const sub = (id: string, status: "idea" | "submitted", deadline: string) => ({
    id, title: id, kind: "festival" as const, url: null, deadline, fee: null, status, submittedAt: null, notes: null, updatedAt: "",
  });
  const v = buildHq({
    contacts: [],
    actions: [],
    submissions: [sub("fest", "idea", "2026-10-10"), sub("sent", "submitted", "2026-10-09"), sub("far", "idea", "2027-01-01")],
  }, NOW);
  assert.deepEqual(v.deadlinesSoon.map((s) => s.id), ["fest"]);
  assert.equal(v.openSubmissions, 2);
  assert.equal(v.empty, false);
});

test('activity counts do not call all completed actions sends or include future timestamps',async()=>{
 const v=buildHq({contacts:[],actions:[action('read','done','2026-10-06T11:00:00Z'),action('future','done','2027-10-06T11:00:00Z'),action('future-approval','pending','2027-10-06T11:00:00Z')]},NOW);
 assert.equal(v.completedActionsLast30Days,1);assert.equal(v.actionLogRows,3);assert.equal(v.pendingApprovals.length,0);
 const {readFileSync}=await import('node:fs');const view=readFileSync('components/label/LabelHq.tsx','utf8');assert.doesNotMatch(view,/sent by your team/);assert.match(view,/not a sent-message count/);assert.match(view,/up to 50/);
});
