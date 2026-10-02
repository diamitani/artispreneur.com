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

test("every agent-library skill folder and registry entry loads from the live catalog", async () => {
  const { readdirSync, existsSync, readFileSync } = await import("node:fs");
  const folders = readdirSync("agents/skills").filter((f) => existsSync(`agents/skills/${f}/SKILL.md`));
  const registry = JSON.parse(readFileSync("lib/rostr/skill-registry.json", "utf8"));
  const regSlugs: string[] = (Array.isArray(registry) ? registry : registry.skills ?? Object.values(registry))
    .map((s: { id?: string; slug?: string; skill_id?: string }) => s.id ?? s.slug ?? s.skill_id)
    .filter(Boolean);
  for (const slug of Array.from(new Set([...folders, ...regSlugs]))) {
    assert.ok(getSkill(slug), `${slug}: in agents/skills or the registry but not loadable by use_skill`);
  }
});

test("aliases load the shop skill they duplicate", () => {
  assert.equal(getSkill("epk-build")?.slug, "create-an-epk");
  assert.equal(getSkill("release-plan")?.slug, "release-music-with-dsp");
  assert.equal(getSkill("content-calendar")?.slug, "create-content-calendar");
});

test("prompt library loads every prompt with a title, category, agent and text", async () => {
  const { PROMPTS, getPromptCategories } = await import("../lib/prompts");
  assert.ok(PROMPTS.length >= 257, `only ${PROMPTS.length} prompts`);
  assert.ok(getPromptCategories().length >= 20);
  for (const p of PROMPTS) {
    assert.ok(p.title && p.category && p.agent && p.prompt.length > 100, `prompt ${p.id} incomplete`);
  }
  assert.equal(new Set(PROMPTS.map((p) => p.id)).size, PROMPTS.length, "duplicate prompt ids");
});

test("skill contract: desk exists, tools allowlisted, steps and guardrails present", async () => {
  const { DESK_KINDS } = await import("../lib/desks/config");
  const ALLOWED = new Set(["create_document", "search_directory", "create_video", "get_epk_variant_spec", "validate_epk", "create_sub_agent"]);
  for (const s of getSkills()) {
    assert.ok((DESK_KINDS as readonly string[]).includes(s.desk), `${s.slug}: unknown desk "${s.desk}"`);
    for (const t of s.tools) assert.ok(ALLOWED.has(t), `${s.slug}: tool "${t}" is not allowlisted`);
    assert.ok(s.steps.length >= 3, `${s.slug}: needs at least 3 steps`);
    assert.ok(s.guardrails.length >= 1, `${s.slug}: needs a guardrail`);
    assert.ok(s.minutes > 0 && s.minutes <= 60, `${s.slug}: unrealistic minutes`);
  }
});
