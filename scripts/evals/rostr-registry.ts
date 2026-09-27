/** Offline structural checks. No remote calls or paid preview consumption. */
import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ROSTR_SKILLS, MUSIC_CONTRACT_FINDER, applySkillContract, rostrSkill } from "../../lib/rostr/skills";
import { compileManifest, validateManifest } from "../../lib/rostr/pal";

assert.equal(ROSTR_SKILLS.length, 51);
assert.equal(new Set(ROSTR_SKILLS.map((s) => s.id)).size, 51);
for (const skill of ROSTR_SKILLS) {
  assert.ok(existsSync(resolve(skill.source)), `${skill.id} package absent`);
  assert.ok(existsSync(resolve(`agents/${skill.outputSchema}`)), `${skill.id} output schema absent`);
  assert.equal(skill.availability, "queued_only", `${skill.id} unavailable in shipped registry`);
  assert.ok(skill.criteria.length);
}
assert.equal(rostrSkill("get-ein")?.source, "agents/skills/get-ein/SKILL.md");
assert.equal(rostrSkill("contract-intake")?.kind, "internal");
assert.equal(MUSIC_CONTRACT_FINDER.availability, "artifact_missing");
const ein = rostrSkill("get-ein")!;
const manifest = applySkillContract(compileManifest({
  projectId: "artispreneur", agent: { id: ein.owner!, name: ein.title, systemPrompt: "", skills: [ein.id] },
  goal: "Help me apply for an EIN", skillName: ein.id, allowedTools: [],
}), ein);
validateManifest(manifest);
assert.equal(manifest.allowedTools.length, 0);
assert.ok(manifest.completionCriteria.some((s) => s.includes("SSN")));
assert.ok(!manifest.skillText.includes("SSN Collection"));
console.log("ROSTR registry: 51 source/schema contracts, safe EIN and missing finder verified");
