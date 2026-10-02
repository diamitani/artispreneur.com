import test from "node:test";
import assert from "node:assert/strict";
import { getSkills, getSkill } from "../lib/skills/catalog";
import { getProduct, isFreeSkillProduct, getMarketplaceSkillProducts } from "../lib/products";
import { skillAccessFor } from "../lib/skills/access-rules";

// "The skills must work and load": every shop skill must resolve to a product,
// carry a full playbook and starter, and be usable by a signed-in member.

test("every catalog skill has a product, playbook, starter, inputs and deliverables", () => {
  const skills = getSkills();
  assert.ok(skills.length >= 33, `only ${skills.length} skills`);
  for (const s of skills) {
    assert.ok(getProduct(s.slug), `${s.slug}: no product`);
    assert.ok(s.playbook.length >= 200, `${s.slug}: playbook too short`);
    assert.ok(s.starter.trim(), `${s.slug}: no starter`);
    assert.ok(s.inputs.length && s.deliverables.length, `${s.slug}: missing inputs/deliverables`);
    assert.equal(getSkill(s.slug)?.slug, s.slug);
  }
});

test("every marketplace product has a skill package (no orphan shop cards)", () => {
  for (const p of getMarketplaceSkillProducts()) assert.ok(getSkill(p.slug), `${p.slug}: product without a skill package`);
});

test("free skills stay usable after the preview is spent", () => {
  for (const s of getSkills()) {
    const product = getProduct(s.slug);
    if (!product || !isFreeSkillProduct(product)) continue;
    const access = skillAccessFor({ product, isFree: isFreeSkillProduct, subscribed: false, owned: false, previewsLeft: 0, previewsKnown: true });
    assert.notEqual(access, "locked", `${s.slug} is free but reads as locked`);
  }
});

test("paid skills still lock when nothing is left", () => {
  const paid = { slug: "x", amountCents: 1000 } as never;
  assert.equal(skillAccessFor({ product: paid, isFree: () => false, subscribed: false, owned: false, previewsLeft: 0, previewsKnown: true }), "locked");
  assert.equal(skillAccessFor({ product: paid, isFree: () => false, subscribed: true, owned: false, previewsLeft: 0, previewsKnown: true }), "subscription");
});
