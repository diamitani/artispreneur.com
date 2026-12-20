import test from "node:test";
import assert from "node:assert/strict";
import registry from "../../lib/rostr/skill-registry.json";
import { validateAgentManifest, validateManifest, compileManifest, HUMAN_REVIEW_CRITERION } from "../../lib/rostr/pal";
import { applySkillContract, rostrSkill } from "../../lib/rostr/skills";
import { ROSTR_AGENTS, TEXT_WORKER_SKILLS } from "../../lib/rostr/agents";
import { unsourcedNumbers, checkDraft, verifyCompletion, DRAFT_CRITERIA } from "../../lib/rostr/verification";

const known = new Set(registry.map((e) => e.id));
const good = {
  projectId: "artispreneur", skillName: "create-an-artist-bio", allowedTools: [], maxSteps: 12,
  completionCriteria: [DRAFT_CRITERIA.nonEmpty, HUMAN_REVIEW_CRITERION], needsApproval: [],
};

test("every agents/<slug>/ folder compiles to a valid, no-tool review agent", () => {
  assert.deepEqual(Array.from(TEXT_WORKER_SKILLS).sort(),
    ["create-an-artist-bio", "create-split-sheet-agreement", "generate-social-media-content", "license-music", "music-contract-agent", "write-music-video-treatment"]);
  for (const agent of ROSTR_AGENTS) {
    assert.doesNotThrow(() => validateAgentManifest(agent.manifest, known), agent.slug);
    assert.ok(agent.manifest.completionCriteria.includes(HUMAN_REVIEW_CRITERION), agent.slug);
    assert.match(agent.instructions, /never/i, `${agent.slug} instructions state its boundaries`);
  }
});

test("PAL rejects agent manifests that widen authority or drop human review", () => {
  assert.doesNotThrow(() => validateAgentManifest(good, known));
  const bad: Array<[Record<string, unknown>, RegExp]> = [
    [{ ...good, allowedTools: ["email_send"] }, /read-only tools/],
    [{ ...good, completionCriteria: [DRAFT_CRITERIA.nonEmpty] }, /must include/],
    [{ ...good, skillName: "not-a-skill" }, /skill-registry/],
    [{ ...good, maxSteps: 13 }, /maxSteps/],
    [{ ...good, projectId: "other" }, /projectId/],
    [{ ...good, needsApproval: ["publish"] }, /needsApproval/],
    [{ ...good, completionCriteria: [HUMAN_REVIEW_CRITERION, HUMAN_REVIEW_CRITERION] }, /unique/],
    [{ ...good, sneaky: true }, /unknown key/],
  ];
  for (const [manifest, error] of bad) assert.throws(() => validateAgentManifest(manifest, known), error);
});

test("numbers check flags invented facts and ignores structure", () => {
  const facts = "Maya Reyes, Atlanta. Debut EP in 2023, 12,000 monthly listeners, 35% of fans in Georgia.";
  assert.deepEqual(unsourcedNumbers(facts, "Since 2023 she has reached 12,000 monthly listeners (35%)."), []);
  assert.deepEqual(unsourcedNumbers(facts, "1. Scene 2: she walks in.\n2. Post 3 of 5"), []);
  assert.deepEqual(unsourcedNumbers(facts, "A 150-word bio and a 400 word bio."), []);
  assert.deepEqual(unsourcedNumbers(facts, "She has 1.2M streams and toured in 2019 on a $5,000 budget."),
    ["1.2M", "2019", "$5,000"]);
});

test("a draft's receipt is never complete without human review", () => {
  const criteria = [DRAFT_CRITERIA.nonEmpty, DRAFT_CRITERIA.noClaims, DRAFT_CRITERIA.numbersSourced, HUMAN_REVIEW_CRITERION];
  const receipt = verifyCompletion("goal", criteria, checkDraft("facts", "A clean draft.", criteria, "run:1"));
  assert.equal(receipt.complete, false);
  assert.deepEqual(receipt.unverified, [HUMAN_REVIEW_CRITERION]);
  assert.deepEqual(receipt.rejected, []);
  const claims = checkDraft("facts", "Done! I've posted it and it has been saved.", criteria, "run:1");
  assert.equal(claims.find((c) => c.criterion === DRAFT_CRITERIA.noClaims)?.state, "failed");
  const empty = checkDraft("facts", "   ", criteria, "run:1");
  assert.equal(empty.find((c) => c.criterion === DRAFT_CRITERIA.nonEmpty)?.state, "failed");
});

// PAL manifests share the agent-manifest ceiling and can never drop review.
test("PAL manifests cap steps at 12 and always carry the human review criterion", () => {
  const agent = { id: "manager", name: "Manager", systemPrompt: "", skills: [] };
  const m = compileManifest({ projectId: "artispreneur", agent, goal: "Plan my release", maxSteps: 500 });
  assert.equal(m.maxSteps, 12, "a caller or model cannot raise the step budget");
  assert.ok(m.completionCriteria.includes(HUMAN_REVIEW_CRITERION));
  assert.doesNotThrow(() => validateManifest(m));
  assert.throws(() => validateManifest({ ...m, maxSteps: 13 }), /invalid PAL manifest/);
  assert.throws(() => validateManifest({ ...m, completionCriteria: ["Produce something"] }), /human review/);
  const ein = rostrSkill("get-ein");
  if (ein?.availability === "queued_only") {
    assert.ok(applySkillContract(m, ein).completionCriteria.includes(HUMAN_REVIEW_CRITERION),
      "contracts without the criterion still get it");
  }
});
