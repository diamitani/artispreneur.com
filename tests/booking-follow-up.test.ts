import * as assert from "node:assert/strict";
import { test } from "node:test";
import { buildBookingDraft, readBookingInput, readPastedBookingHeaders, selectedBookingDetail } from "../lib/artie/booking-follow-up";

const paste = `From: Jordan <booking@example.net>\nTo: Artist <artist@example.org>\nSubject: Re: June showcase\n\nAre you available for the June showcase?\n\n> From: not-a-recipient@example.com`;
const input = { to: "booking@example.net", subject: "Re: June showcase", detail: "June showcase", epkId: "epk_artist" };

test("paste parses the first header block and pre-fills a thread-grounded detail", () => {
  const fields = readPastedBookingHeaders(paste);
  assert.deepEqual(fields, { subject: input.subject, suggestedTo: input.to, detail: input.detail });
  assert.equal(selectedBookingDetail(paste, fields.detail), input.detail);
  assert.equal(readPastedBookingHeaders("A body with no headers\nFrom: bad@example.org").suggestedTo, "");
  assert.equal(selectedBookingDetail(paste, "unmentioned event"), null);
});

test("the completed draft uses the confirmed recipient, cue and owned public kit, with review still pending", () => {
  const accepted = readBookingInput(input);
  assert.ok(accepted);
  const draft = buildBookingDraft(accepted, "artist-name", "run-1");
  assert.ok(draft);
  assert.equal(draft.to, input.to);
  assert.equal(draft.subject, input.subject);
  assert.match(draft.body, /June showcase/);
  assert.match(draft.body, /https:\/\/www\.artispreneur\.com\/sites\/artist-name/);
  assert.doesNotMatch(draft.body, /not-a-recipient|Are you available/);
  assert.equal(draft.verification.complete, false);
  assert.equal(draft.verification.unverified.length, 1);
  assert.equal(draft.status, "draft_pending_review");
});

test("rejects headers or extra recipients in inputs, arbitrary URLs and private data", () => {
  for (const x of [
    { ...input, to: "booking@example.net, cc@example.org" },
    { ...input, subject: "booking\r\nBcc: test@example.org" },
    { ...input, detail: "routing number 12345" },
    { ...input, detail: "look at https://example.org" },
    { ...input, detail: "private email test@example.test" },
    { ...input, epkId: "//offsite.example" },
    { ...input, thread: paste },
  ]) assert.equal(readBookingInput(x), null);
});

test("fact checker refuses completed action claims even when copied from the thread", () => {
  const accepted = readBookingInput({ ...input, detail: "I sent the contract" });
  assert.ok(accepted);
  assert.equal(buildBookingDraft(accepted, "artist-name", "run-1"), null);
});
