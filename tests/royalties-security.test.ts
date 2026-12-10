/**
 * Royalties execution layer security: SSN/TIN never in plaintext storage,
 * plans, logs, audit, errors or MCP/chat I/O; masked screenshots; submit
 * gated by the artist's hash-bound confirmation.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";

process.env.SENSITIVE_DATA_KEY = randomBytes(32).toString("hex");

import { openSecret, sealSecret } from "../lib/secure/crypto";
import { looksSensitive, redactText, redactValue } from "../lib/secure/redact";
import { MemorySensitiveStore } from "../lib/secure/store";
import { validateTaxId } from "../lib/secure/tax-id";
import { DESTINATIONS, apiSummary, destination } from "../lib/royalties/destinations";
import { buildPlan, missingProfileFields, planHash } from "../lib/royalties/runner/plan";
import { runPlan } from "../lib/royalties/runner/runner";
import { MemoryAuditSink } from "../lib/royalties/runner/audit";
import { FakeDriver } from "../lib/royalties/runner/drivers/fake";
import { ROYALTIES_TOOLS, callRoyaltiesTool, containsSensitive } from "../lib/mcp/royalties-tools";
import type { ArtistProfile } from "../lib/royalties/runner/types";

const SSN = "123-45-6789";
const USER = "00000000-0000-4000-8000-000000000001";
const profile: ArtistProfile = {
  legalFirstName: "Solana", legalLastName: "Ray", email: "solana@example.com", phone: "312-555-0100", dateOfBirth: "1998-04-02",
  addressLine1: "1 Main St", city: "Chicago", region: "IL", postalCode: "60601", country: "United States", citizenship: "United States",
};

function everything(...xs: unknown[]): string {
  return JSON.stringify(xs);
}

test("tax ID validation rejects impossible numbers", () => {
  assert.equal(validateTaxId("ssn", SSN).ok, true);
  assert.equal(validateTaxId("ssn", "000-12-3456").ok, false);
  assert.equal(validateTaxId("ssn", "666-12-3456").ok, false);
  assert.equal(validateTaxId("ssn", "912-34-5678").ok, false);
  assert.equal(validateTaxId("itin", "912-70-5678").ok, true);
  assert.equal(validateTaxId("ein", "07-1234567").ok, false);
  assert.equal(validateTaxId("ein", "12-3456789").last4, "6789");
});

test("envelope is bound to user + token: no plaintext, no cross-user reuse", () => {
  const env = sealSecret("123456789", { userId: USER, token: "tok_a", kind: "ssn" });
  assert.ok(!env.includes("123456789"));
  assert.equal(openSecret(env, { userId: USER, token: "tok_a", kind: "ssn" }), "123456789");
  assert.throws(() => openSecret(env, { userId: "someone-else", token: "tok_a", kind: "ssn" }));
  assert.throws(() => openSecret(env, { userId: USER, token: "tok_b", kind: "ssn" }));
});

test("store keeps only ciphertext; other users can't resolve the token", async () => {
  const store = new MemorySensitiveStore();
  const meta = await store.put(USER, "ssn", "123456789", "6789");
  assert.match(meta.token, /^tok_[a-f0-9]{32}$/);
  assert.ok(!store.rawEnvelope(meta.token)!.includes("123456789"));
  assert.equal(await store.resolve("intruder", meta.token, "test"), null);
  assert.equal(await store.resolve(USER, meta.token, "test"), "123456789");
});

test("redaction catches SSN/EIN shapes, bare digits, known secrets and Luhn card numbers", () => {
  assert.equal(redactText(`ssn ${SSN} ok`), "ssn [REDACTED] ok");
  assert.equal(redactText("ein 12-3456789"), "ein [REDACTED]");
  assert.equal(redactText("typed 123456789 here"), "typed [REDACTED] here");
  assert.equal(redactText("card 4242 4242 4242 4242"), "card [REDACTED]");
  assert.equal(redactText("order 1234567890123"), "order 1234567890123"); // not Luhn
  assert.equal(redactText("value=Ab9z", ["Ab9z"]), "value=[REDACTED]");
  assert.deepEqual(redactValue({ ssn: "x", nested: { note: `id ${SSN}` } }), { ssn: "[REDACTED]", nested: { note: "id [REDACTED]" } });
  assert.equal(looksSensitive("my ssn is 123 45 6789"), true);
  assert.equal(looksSensitive("ISRC USAP12400109"), false);
});

test("destinations: honest API status — no PRO has a public registration API", () => {
  for (const id of ["bmi", "ascap", "sesac", "gmr"]) {
    const d = destination(id)!;
    assert.notEqual(d.api.status, "partner_only");
    assert.match(apiSummary(d), /no public/);
  }
  assert.ok(destination("sesac")!.inviteOnly);
  assert.ok(DESTINATIONS.every((d) => d.feeNote.length > 0));
});

test("plans hold tokens, never secrets; review masks the tax ID", async () => {
  const store = new MemorySensitiveStore();
  const meta = await store.put(USER, "ssn", "123456789", "6789");
  const plan = buildPlan({ userId: USER, destination: "bmi", purpose: "writer_registration", profile, taxId: { token: meta.token, kind: "ssn", last4: "6789" } });
  const json = JSON.stringify(plan);
  assert.ok(!json.includes("123456789") && !json.includes(SSN));
  assert.ok(json.includes(meta.token));
  assert.ok(plan.review.some((r) => r.field === "SSN" && r.value === "•••-••-6789"));
  assert.equal(plan.template.verified, false);
  assert.ok(plan.steps.some((s) => s.op === "pause" && s.reason === "payment"), "payment is always a pause");
  assert.deepEqual(missingProfileFields(plan, profile), []);
  assert.throws(() => buildPlan({ userId: USER, destination: "bmi", purpose: "writer_registration", profile }), /tax_id_required/);
  assert.throws(() => buildPlan({ userId: USER, destination: "sesac", purpose: "writer_registration", profile }), /invite_only/);
  assert.throws(() => buildPlan({ userId: USER, destination: "mlc", purpose: "work_registration", profile, work: { title: "x", writers: [{ name: "a", share: 60 }] } }), /splits_must_total_100/);
});

async function setup() {
  const store = new MemorySensitiveStore();
  const meta = await store.put(USER, "ssn", "123456789", "6789");
  const plan = buildPlan({ userId: USER, destination: "bmi", purpose: "writer_registration", profile, taxId: { token: meta.token, kind: "ssn", last4: "6789" } });
  // Drop the pauses so the run reaches the submit step in one go.
  plan.steps = plan.steps.filter((s) => s.op !== "pause");
  return { store, plan };
}

test("runner: unconfirmed run fills (secret injected only into the driver) and stops before submit", async () => {
  const { store, plan } = await setup();
  const driver = new FakeDriver();
  const audit = new MemoryAuditSink();
  const r = await runPlan({ runId: "run-1", plan, profile, driver, store, audit, confirmation: null });
  assert.equal(r.status, "blocked");
  assert.equal(r.error, "confirmation_required");
  assert.ok(driver.actions.some((a) => a.op === "fill" && a.value === "123456789"), "secret typed into the page");
  assert.ok(!driver.actions.some((a) => a.op === "click" && a.target === "Submit"), "never clicked submit");
  assert.ok(audit.events.some((e) => e.event === "submit_blocked"));
  assert.ok(!everything(r.log, r.error, audit.events).includes("123456789"), "secret absent from log/audit/result");
  assert.ok(driver.masksSeen.length > 0 && driver.masksSeen.every((m) => m.some((t) => t.label === "Social Security Number")), "screenshots masked");
  assert.equal(store.accessLog.length, 1);
});

test("runner: confirmation must match this exact plan + profile and its owner", async () => {
  const { store, plan } = await setup();
  const hash = planHash(plan, profile);
  const changed = await runPlan({ runId: "r", plan, profile: { ...profile, city: "Detroit" }, driver: new FakeDriver(), store, audit: new MemoryAuditSink(), confirmation: { userId: USER, planHash: hash, confirmedAt: "now" } });
  assert.equal(changed.status, "blocked", "profile changed after review");
  const wrongUser = await runPlan({ runId: "r", plan, profile, driver: new FakeDriver(), store, audit: new MemoryAuditSink(), confirmation: { userId: "other", planHash: hash, confirmedAt: "now" } });
  assert.equal(wrongUser.status, "blocked");
  const driver = new FakeDriver();
  const audit = new MemoryAuditSink();
  const ok = await runPlan({ runId: "r", plan, profile, driver, store, audit, confirmation: { userId: USER, planHash: hash, confirmedAt: "now" } });
  assert.equal(ok.status, "completed");
  assert.ok(driver.actions.some((a) => a.op === "click" && a.target === "Submit"));
  assert.ok(audit.events.some((e) => e.event === "submitted"));
});

test("runner: driver errors that echo the typed value are redacted", async () => {
  const { store, plan } = await setup();
  const driver = new FakeDriver({ failOnFillOf: "Social Security Number" });
  const audit = new MemoryAuditSink();
  const r = await runPlan({ runId: "r", plan, profile, driver, store, audit, confirmation: null });
  assert.equal(r.status, "failed");
  assert.ok(!everything(r, audit.events).includes("123456789"), "no secret in error/audit");
  assert.match(r.error ?? "", /\[REDACTED\]/);
});

test("runner: pauses for the artist and uses Live View handoff when available", async () => {
  const store = new MemorySensitiveStore();
  const meta = await store.put(USER, "ssn", "123456789", "6789");
  const plan = buildPlan({ userId: USER, destination: "bmi", purpose: "writer_registration", profile, taxId: { token: meta.token, kind: "ssn", last4: "6789" } });
  const paused = await runPlan({ runId: "r", plan, profile, driver: new FakeDriver(), store, audit: new MemoryAuditSink(), confirmation: null });
  assert.equal(paused.status, "paused");
  assert.equal(paused.pause?.reason, "account_creation");
  assert.equal(paused.nextStep, 1);

  const driver = new FakeDriver();
  let shared = "";
  (driver as unknown as { handoff: unknown }).handoff = async (_i: string, _t: number, onLive: (u: string) => Promise<void>) => {
    await onLive("https://live.example/view");
    return { outcome: "done" };
  };
  const r = await runPlan({ runId: "r", plan, profile, driver, store, audit: new MemoryAuditSink(), confirmation: null, onHandoff: async (i) => { shared = i.liveViewUrl; } });
  assert.equal(shared, "https://live.example/view");
  assert.equal(r.status, "blocked", "handoffs completed, still blocked at submit without confirmation");
});

test("MCP + chat inputs: secrets refused, tools never confirm or execute", async () => {
  assert.equal(containsSensitive({ profile: { note: "ssn 123-45-6789" } }), true);
  assert.equal(containsSensitive({ profile: { city: "Chicago" } }), false);
  const names = ROYALTIES_TOOLS.map((t) => t.name);
  assert.ok(!names.some((n) => /confirm|execute|submit/.test(n)));
  const refused = await callRoyaltiesTool(USER, "plan_royalty_registration", { destination: "bmi", purpose: "writer_registration", profile: { legalFirstName: "4242424242424242" } }, { sb: null, createRun: async () => ({ ok: true }), listRuns: async () => [], sweep: async () => ({ ok: true }) as never });
  assert.equal(refused.isError, true);
  assert.match(String(refused.structuredContent.error), /secure form/);
  const listed = await callRoyaltiesTool(USER, "list_royalty_destinations", {}, { sb: null, createRun: async () => ({ ok: true }), listRuns: async () => [], sweep: async () => ({ ok: true }) as never });
  assert.ok(Array.isArray(listed.structuredContent.destinations));
});
