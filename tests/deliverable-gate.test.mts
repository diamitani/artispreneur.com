import test, { mock } from "node:test";
import assert from "node:assert/strict";
mock.module("server-only", { namedExports: {} });
const { gateDeliverable } = await import("../app/api/chat/tools");
const { getProduct, isFreeSkillProduct } = await import("../lib/products");
const { getSkills } = await import("../lib/skills/catalog");

// Entitlements fail closed: when the artist's access could not be loaded,
// a paid skill's deliverable must not save for free.
// Every skill is free right now, so there is no paid skill to test. This runs
// again automatically if a paid skill returns to the catalog.
const paidSkill = getSkills().find((sk) => {
  const product = getProduct(sk.slug);
  return product && !isFreeSkillProduct(product);
});
test("paid skill does not save when entitlements are unavailable", { skip: !paidSkill && "no paid skills in the catalog" }, async () => {
  const slug = paidSkill!.slug;
  const blocked = await gateDeliverable(undefined, slug);
  assert.ok(blocked, "save is refused");
  assert.equal(blocked!.locked, true);
  assert.match(blocked!.note, /Nothing was charged/);
});

test("free skill still saves when entitlements are unavailable", async () => {
  const product = getProduct("create-an-artist-bio");
  assert.ok(product && isFreeSkillProduct(product), "create-an-artist-bio is free");
  assert.equal(await gateDeliverable(undefined, "create-an-artist-bio"), null);
});

test("general help (no skill) is never charged", async () => {
  assert.equal(await gateDeliverable(undefined, undefined), null);
  assert.equal(await gateDeliverable(undefined, "not-a-real-skill"), null);
});

// AGENTS.md rule 3: artist-facing drafts are read back against the artist's
// own messages; anything unsourced is surfaced for confirmation.
const { factCheckDraft } = await import("../app/api/chat/tools");
const facts = "I'm Vale Circuit, a producer from Chicago. My single Night Static came out in March.";

test("fact check flags invented numbers and names in an artist-facing draft", () => {
  const draft = "# Vale Circuit\nChicago producer behind Night Static, with 2.4 million streams and a slot at Lollapalooza Festival.";
  const result = factCheckDraft(facts, draft, "bio");
  assert.equal(result?.state, "needs_review");
  assert.ok(result!.unsourced.some((u: string) => u.includes("2.4")), "invented stream count flagged");
  assert.ok(result!.unsourced.some((u: string) => /Lollapalooza/.test(u)), "invented festival flagged");
});

test("fact check passes a draft built only from supplied facts", () => {
  const draft = "# Vale Circuit\nVale Circuit is a producer from Chicago. The single Night Static came out in March.";
  assert.deepEqual(factCheckDraft(facts, draft, "bio"), { state: "passed", unsourced: [] });
});

test("fact check skips internal documents and runs without a source", () => {
  assert.equal(factCheckDraft(facts, "Budget: $4,000 for mixing", "doc"), null);
  assert.equal(factCheckDraft(undefined, "2.4 million streams", "bio"), null);
});
