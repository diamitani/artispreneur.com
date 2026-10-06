import test from "node:test";
import assert from "node:assert/strict";
import { buildPack, gptInstructions, GPT_INSTRUCTION_LIMIT, PACK_ROOT, promptsCsv } from "../lib/export/pack";
import { getSkills } from "../lib/skills/catalog";
import { PROMPTS } from "../lib/prompts";

const pack = buildPack();
const paths = Object.keys(pack);

test("pack contains every skill (Claude folders) and every prompt", () => {
  for (const s of getSkills()) assert.ok(pack[`${PACK_ROOT}/claude/skills/${s.slug}/SKILL.md`], `${s.slug} missing`);
  assert.ok(pack[`${PACK_ROOT}/claude/skills/omaskill/SKILL.md`], "omaskill missing");
  assert.ok(pack[`${PACK_ROOT}/claude/skills/epk-builder/SKILL.md`], "epk-builder missing");
  const md = pack[`${PACK_ROOT}/prompts/prompt-library.md`];
  for (const p of PROMPTS) assert.ok(md.includes(`### ${p.id}. ${p.title}`), `prompt ${p.id} missing`);
  assert.equal(JSON.parse(pack[`${PACK_ROOT}/prompts/prompt-library.json`]).length, PROMPTS.length);
});

test("Custom GPT: instructions fit the limit, knowledge files stay under 20, setup guide present", () => {
  const instr = pack[`${PACK_ROOT}/chatgpt/custom-gpt/instructions.txt`];
  assert.ok(instr.length < GPT_INSTRUCTION_LIMIT, `instructions are ${instr.length} chars`);
  assert.equal(instr, gptInstructions());
  const knowledge = paths.filter((p) => p.includes("/chatgpt/custom-gpt/knowledge/"));
  assert.ok(knowledge.length >= 2 && knowledge.length <= 20, `${knowledge.length} knowledge files`);
  assert.ok(pack[`${PACK_ROOT}/chatgpt/custom-gpt/SETUP.md`].includes("instructions.txt"));
  assert.equal(pack[`${PACK_ROOT}/chatgpt/custom-gpt/conversation-starters.txt`].trim().split("\n").length, 4);
});

test("instructions carry the guardrails: no invented facts, one next action, no SSNs", () => {
  const instr = pack[`${PACK_ROOT}/chatgpt/custom-gpt/instructions.txt`];
  for (const must of ["NEVER invent facts", "ONE next action", "SSN", "Is it quality work?", "Art Means Business."]) {
    assert.ok(instr.includes(must), `missing: ${must}`);
  }
});

test("outside-the-app note explains platform tool names in every skill file", () => {
  for (const [path, text] of Object.entries(pack)) {
    if (/\/claude\/skills\/(?!omaskill|epk-builder)[^/]+\/SKILL\.md$/.test(path)) {
      assert.match(text, /Using this outside the Artispreneur app/, path);
    }
  }
});

test("pack has no secrets or personal data", () => {
  const all = Object.values(pack).join("\n");
  assert.doesNotMatch(all, /service_role|SUPABASE|sk_live|sk_test|whsec_|gptpat123@gmail/i);
});

test("CSV export quotes cells and neutralizes spreadsheet formulas", () => {
  const csv = promptsCsv([{ id: 1, title: '=HYPERLINK("x")', category: "A, B", categorySlug: "a", agent: "Agent", prompt: 'Say "hi"', inputs: ["x"], output: "y" }]);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
  assert.match(csv, /"A, B"/);
  assert.match(csv, /"Say ""hi"""/);
});
