/**
 * Guard for the landing tools showcase (components/marketing/ToolsShowcase.tsx):
 * every curated slug must resolve to a real, runnable shop skill — a stale
 * slug would silently drop a tile or 404 a product link from the homepage.
 *
 * Run: node --experimental-test-module-mocks --conditions=react-server --import tsx --test tests/tools-showcase.test.mts
 */
import assert from "node:assert/strict";
import test from "node:test";

import { getSkill, getSkills } from "../lib/skills/catalog.ts";
import { TOOLS_SHOWCASE_SLUGS } from "../lib/skills/showcase.ts";

test("every showcased tool slug resolves to a real runnable skill", () => {
  assert.ok(TOOLS_SHOWCASE_SLUGS.length >= 6, "showcase should feature a real grid");
  for (const slug of TOOLS_SHOWCASE_SLUGS) {
    const skill = getSkill(slug);
    assert.ok(skill, `showcase slug "${slug}" must exist in the skill catalog`);
    assert.equal(skill!.amountCents, 0, `"${slug}" should be free-for-members`);
    assert.ok(skill!.tagline.length > 0, `"${slug}" needs a tagline for the tile`);
  }
});

test("every catalog skill carries the full arming package (plugin, starter, desk)", () => {
  // Backs the landing claim "each one arms your agent to do a real job":
  // arming = the desk loads the playbook via use_skill and the starter
  // queues the guided run. Structural guarantee, not runtime proof.
  for (const s of getSkills()) {
    assert.ok(s.playbook.length > 0, `"${s.slug}" missing agent playbook (SKILL.md body)`);
    assert.ok(s.starter.length > 0, `"${s.slug}" missing starter prompt`);
    assert.ok(s.deliverables.length > 0, `"${s.slug}" missing deliverables`);
    assert.ok(s.desk.length > 0, `"${s.slug}" missing desk assignment`);
    assert.ok(s.icon.length > 0, `"${s.slug}" missing icon`);
  }
});

test("showcase 'browse all' count matches the live catalog", () => {
  const total = getSkills().length;
  assert.ok(total >= TOOLS_SHOWCASE_SLUGS.length, "catalog must cover the showcase");
  assert.ok(total >= 40, `catalog shrank unexpectedly (${total} skills)`);
});
