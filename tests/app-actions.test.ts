import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTION_TTL_MS,
  actionWords,
  classifyAction,
  compactInputSchema,
  compactResult,
  followUpDate,
  humanizeSlug,
  isValidToolSlug,
  isValidToolkitSlug,
  nextStatus,
  previewArgs,
} from "../lib/integrations/actions";

test("reads run, anything that could send or change is a write", () => {
  const read = ["GMAIL_FETCH_EMAILS", "GMAIL_LIST_THREADS", "GOOGLECALENDAR_FIND_EVENT", "GOOGLEDRIVE_DOWNLOAD_FILE", "SPOTIFY_GET_CURRENT_USERS_PROFILE", "GMAIL_LIST_DRAFTS"];
  for (const slug of read) assert.equal(classifyAction({ slug }), "read", slug);

  const write = [
    "GMAIL_SEND_EMAIL", "GMAIL_REPLY_TO_THREAD", "GMAIL_CREATE_EMAIL_DRAFT", "GMAIL_DELETE_MESSAGE",
    "GOOGLECALENDAR_CREATE_EVENT", "INSTAGRAM_CREATE_MEDIA_CONTAINER", "SLACK_SEND_MESSAGE",
    "GOOGLEDRIVE_UPLOAD_FILE", "GMAIL_FETCH_AND_DELETE", "SHOPIFY_UPDATE_PRODUCT",
  ];
  for (const slug of write) assert.equal(classifyAction({ slug }), "write", slug);
});

test("unknown verbs default to write (safe by default)", () => {
  assert.equal(classifyAction({ slug: "MAILCHIMP_BLAST_CAMPAIGN" }), "write");
  assert.equal(classifyAction({ slug: "X" }), "write");
  assert.equal(classifyAction({ slug: "" }), "write");
});

test("external read-only hints cannot bypass write approval", () => {
  assert.equal(classifyAction({ slug: "NOTION_QUERY_THING_SYNC", tags: ["readOnlyHint"] }), "write");
  assert.equal(classifyAction({ slug: "GMAIL_FETCH_EMAILS", tags: ["readOnlyHint", "destructiveHint"] }), "write");
});

test("toolkit prefixes with underscores are stripped correctly", () => {
  assert.deepEqual(actionWords("ONE_DRIVE_LIST_FILES", "one_drive"), ["LIST", "FILES"]);
  assert.equal(classifyAction({ slug: "ONE_DRIVE_LIST_FILES", toolkitSlug: "one_drive" }), "read");
  assert.equal(classifyAction({ slug: "ONE_DRIVE_UPLOAD_FILE", toolkitSlug: "one_drive" }), "write");
  assert.equal(humanizeSlug("GMAIL_SEND_EMAIL", "gmail"), "Send email");
});

test("slug validation rejects anything that could reach a different URL path", () => {
  assert.ok(isValidToolSlug("GMAIL_SEND_EMAIL"));
  assert.ok(!isValidToolSlug("gmail_send_email"));
  assert.ok(!isValidToolSlug("GMAIL/../ADMIN"));
  assert.ok(!isValidToolSlug("A"));
  assert.ok(isValidToolkitSlug("googlecalendar"));
  assert.ok(isValidToolkitSlug("one_drive"));
  assert.ok(!isValidToolkitSlug("Gmail"));
  assert.ok(!isValidToolkitSlug("gmail?x=1"));
});

test("only a fresh pending action can be approved or cancelled", () => {
  const now = new Date("2026-10-05T12:00:00Z");
  const fresh = { status: "pending" as const, createdAt: "2026-10-05T11:00:00Z" };
  assert.deepEqual(nextStatus(fresh, "approve", now), { ok: true, status: "running" });
  assert.deepEqual(nextStatus(fresh, "cancel", now), { ok: true, status: "cancelled" });

  for (const status of ["running", "done", "failed", "cancelled", "expired"] as const) {
    assert.deepEqual(nextStatus({ status, createdAt: fresh.createdAt }, "approve", now), { ok: false, reason: "not_pending" }, status);
  }

  const stale = { status: "pending" as const, createdAt: new Date(now.getTime() - ACTION_TTL_MS - 1000).toISOString() };
  assert.deepEqual(nextStatus(stale, "approve", now), { ok: false, reason: "expired" });
  assert.deepEqual(nextStatus({ status: "pending", createdAt: "not a date" }, "approve", now), { ok: false, reason: "expired" });
});

test("approval preview is readable, skips empties and cuts long values", () => {
  const preview = previewArgs({
    recipient_email: "sam@hideout.example",
    subject: "Booking: Nova Reyes, March 14",
    body: "x".repeat(2000),
    cc: "",
    bcc: null,
    attachments: [{ name: "epk.pdf" }],
  });
  assert.deepEqual(preview.map((p) => p.key), ["recipient email", "subject", "body", "attachments"]);
  assert.ok(preview[2].value.length < 700 && preview[2].value.endsWith("…"));
  assert.equal(preview[3].value, '[{"name":"epk.pdf"}]');
  assert.deepEqual(previewArgs(null), []);

  const many = Object.fromEntries(Array.from({ length: 35 }, (_, i) => [`field_${i}`, "v"]));
  const capped = previewArgs(many);
  assert.equal(capped.length, 31);
  assert.equal(capped[30].key, "more");
  assert.match(capped[30].value, /^5 more fields not shown/);
});

test("big results are capped; small ones pass through untouched", () => {
  assert.deepEqual(compactResult({ a: 1 }), { a: 1 });
  assert.equal(compactResult("short"), "short");
  const big = compactResult({ emails: "y".repeat(10_000) }, 100) as { truncated: boolean; preview: string };
  assert.equal(big.truncated, true);
  assert.equal(big.preview.length, 100);
});

test("input schemas are trimmed to what the model needs, required first", () => {
  const { fields } = compactInputSchema({
    type: "object",
    properties: {
      cc: { type: "array", description: "Carbon copy" },
      recipient_email: { type: "string", description: "Who gets it" },
      body: { type: "string" },
    },
    required: ["recipient_email", "body"],
  });
  assert.deepEqual(fields.map((f) => [f.name, f.required]), [["recipient_email", true], ["body", true], ["cc", false]]);
  assert.equal(fields[0].description, "Who gets it");
  assert.deepEqual(compactInputSchema(undefined).fields, []);
});

test("follow-up lands 7 days after the send", () => {
  assert.equal(followUpDate(new Date("2026-10-05T23:00:00Z")), "2026-10-12");
  assert.equal(followUpDate(new Date("2026-12-28T10:00:00Z"), 7), "2027-01-04");
});


test("false read-only metadata cannot auto-run sends, deletes or unknown actions", () => {
  for (const slug of ["GMAIL_SEND_EMAIL", "GMAIL_FETCH_AND_DELETE", "GOOGLEDRIVE_GET_AND_SHARE_FILE", "MAILCHIMP_BLAST_CAMPAIGN", "NOTION_QUERY_THING_SYNC"]) {
    assert.equal(classifyAction({slug, tags:["readOnlyHint"]}), "write", slug);
  }
  assert.equal(classifyAction({slug:"GMAIL_FETCH_EMAILS", tags:["readOnlyHint"]}), "read");
});


// Account existence is not proof that its authorization is usable.
import { connectionStatusLabel, isActiveConnection, preferredAccountsByToolkit } from "../lib/integrations/connection-status";

test("only ACTIVE connections are counted and labeled as connected", () => {
  assert.equal(isActiveConnection("ACTIVE"), true);
  assert.equal(isActiveConnection("active"), true);
  assert.equal(connectionStatusLabel("ACTIVE"), "Connected");
  for (const status of ["EXPIRED", "FAILED", "INITIATED", "INACTIVE", "", null, undefined]) {
    assert.equal(isActiveConnection(status), false);
    assert.doesNotMatch(connectionStatusLabel(status), /^Connected/);
  }
});

test("an inactive duplicate cannot hide an active account regardless of order or slug case", () => {
  const active = {id:"active-id",toolkit_slug:"gmail",status:"ACTIVE"};
  const expired = {id:"expired-id",toolkit_slug:"GMAIL",status:"EXPIRED"};
  for (const accounts of [[active,expired],[expired,active]]) {
    const selected = preferredAccountsByToolkit(accounts);
    assert.equal(selected.size, 1);
    assert.equal(selected.get("gmail")?.id, "active-id");
  }
  assert.equal(preferredAccountsByToolkit([expired]).get("gmail")?.id, "expired-id");
});
