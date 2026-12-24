/**
 * Artie team dispatch: one Artie front door, real team members execute
 * behind it. Every skill routes to exactly one specialist (Manager fallback),
 * and the work step carries that member's desk soul + workflow brief.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { teamForSkill, teamSystemPrompt, type ArtieSkillRow } from "../lib/artie/path";
import { ARTIST_SPECIALISTS } from "../lib/agents/specialists";
import { DESK_SOULS } from "../lib/desks/souls.generated";

const skill = (slug: string, name = slug): ArtieSkillRow => ({
  id: `id-${slug}`,
  slug,
  name,
  description: "test skill",
  spec: { instructions: "SKILL INSTRUCTIONS WIN." },
  enabled: true,
});

test("teamForSkill routes registry skills to their specialist", () => {
  assert.equal(teamForSkill("royalty-readiness").id, "pro-agent");
  assert.equal(teamForSkill("create-an-epk").id, "epk-builder-agent");
  assert.equal(teamForSkill("budget-planning").id, "finance-agent");
  assert.equal(teamForSkill("booking-outreach").id, "outreach-agent");
  assert.equal(teamForSkill("create-llc").id, "business-setup-agent");
  assert.equal(teamForSkill("upload-track-to-catalogue").id, "catalog-agent");
});

test("teamForSkill applies canonical P.R.O. aliases", () => {
  assert.equal(teamForSkill("pro-health-check").id, "pro-agent");
  assert.equal(teamForSkill("pro-membership-setup").id, "pro-agent");
});

test("teamForSkill falls back to the Manager for unknown skills", () => {
  const member = teamForSkill("no-such-skill-anywhere");
  assert.equal(member.desk, "main");
  assert.equal(member.name, ARTIST_SPECIALISTS.find((s) => s.desk === "main")!.name);
});

test("every specialist skill slug routes back to that specialist", () => {
  for (const s of ARTIST_SPECIALISTS) {
    for (const slug of s.skills) {
      const routed = teamForSkill(slug);
      assert.equal(routed.desk, s.desk, `${slug} should route to desk ${s.desk}, got ${routed.desk}`);
    }
  }
});

test("teamSystemPrompt carries skill instructions, the team soul, memory and the output contract", () => {
  const team = teamForSkill("create-an-epk");
  const prompt = teamSystemPrompt(skill("create-an-epk"), team, [{ key: "genre", value: "lofi" }]);
  assert.ok(prompt.includes("SKILL INSTRUCTIONS WIN."), "skill instructions present");
  assert.ok(prompt.includes(`you are "${team.name}"`), "team identity present");
  assert.ok(prompt.includes("AGENT SOUL"), "soul block present");
  assert.ok(prompt.includes("genre"), "memory present");
  assert.ok(prompt.includes("Output clean Markdown"), "output contract present");
  // Skill instructions come before the soul addendum so they win on conflict.
  assert.ok(prompt.indexOf("SKILL INSTRUCTIONS WIN.") < prompt.indexOf("AGENT SOUL"));
});

test("teamSystemPrompt uses the desk's real compiled soul", () => {
  const team = teamForSkill("create-an-epk");
  const prompt = teamSystemPrompt(skill("create-an-epk"), team, []);
  const soul = DESK_SOULS[team.desk] ?? "";
  assert.ok(soul.length > 0, "press desk soul exists in the build");
  assert.ok(prompt.includes(soul.slice(0, 200)), "compiled soul text appears in the prompt");
});

test("a skill seeded by migration 067 drafts from its bundled Worker playbook", () => {
  const seeded: ArtieSkillRow = {
    id: "id-get-ein", slug: "get-ein", name: "EIN Registration", description: "x",
    spec: { worker: { agent: "legal-business-setup-agent", skill: "get-ein" } }, enabled: true,
  };
  const prompt = teamSystemPrompt(seeded, teamForSkill("get-ein"), []);
  assert.match(prompt, /running the "EIN Registration" skill/);
  assert.match(prompt, /\[CONFIRM\]/);
  // A row's own instructions still win over the bundled playbook.
  const own = teamSystemPrompt({ ...seeded, spec: { ...seeded.spec, instructions: "OWN WINS." } }, teamForSkill("get-ein"), []);
  assert.match(own, /^OWN WINS\./);
});
