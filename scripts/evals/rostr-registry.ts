/** Offline structural checks. No remote calls or paid preview consumption. */
import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { ROSTR_SKILLS, MUSIC_CONTRACT_FINDER, applySkillContract, rostrSkill } from "../../lib/rostr/skills";
import { compileManifest, validateManifest } from "../../lib/rostr/pal";
import { verifyCompletion } from "../../lib/rostr/verification";

assert.equal(ROSTR_SKILLS.length, 57);
assert.equal(new Set(ROSTR_SKILLS.map((s) => s.id)).size, 57);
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
assert.ok(!(manifest.skillText ?? "").includes("SSN Collection"));
const incomplete = verifyCompletion("EIN checklist", manifest.completionCriteria, []);
assert.equal(incomplete.complete, false);
assert.equal(incomplete.unverified.length, manifest.completionCriteria.length);
const claimed = verifyCompletion("EIN checklist", manifest.completionCriteria, [{
  criterion: manifest.completionCriteria[0], state: "passed", kind: "source_readback",
}]);
assert.equal(claimed.complete, false, "a claim without an evidence ID cannot pass");
const checked = verifyCompletion("EIN checklist", manifest.completionCriteria,
  manifest.completionCriteria.map((criterion, i) => ({
    criterion, state: "passed" as const, kind: "source_readback" as const,
    evidenceId: `record-${i}`,
  })));
assert.equal(checked.complete, true);
assert.equal(verifyCompletion("EIN checklist", manifest.completionCriteria,
  checked.checks.map((c, i) => i === 0 ? { ...c, rejectionReason: "source contradicts claim" } : c)).complete, false);
console.log("ROSTR registry: 57 source/schema contracts, safe EIN and missing finder verified");
