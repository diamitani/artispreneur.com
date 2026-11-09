import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HUMAN_REVIEW_CRITERION as PAL_HUMAN_REVIEW } from "../../lib/rostr/pal";
import { DRAFT_CRITERIA } from "../../lib/rostr/verification";
import { HUMAN_REVIEW_CRITERION as ENGINE_HUMAN_REVIEW } from "../src/core/run";
import { CF_ROOT, REPO_ROOT, listAgentSlugs, loadAgent, HUMAN_REVIEW_CRITERION as PKG_HUMAN_REVIEW } from "../scripts/lib/pkg";
import { createAgent } from "../scripts/new-agent";

test("all three copies of the human-review criterion match lib/rostr/pal.ts (AGENTS.md rule 4)", () => {
  assert.equal(ENGINE_HUMAN_REVIEW, PAL_HUMAN_REVIEW);
  assert.equal(PKG_HUMAN_REVIEW, PAL_HUMAN_REVIEW);
});

test("every migrated agent is a valid package", () => {
  const slugs = listAgentSlugs();
  assert.equal(slugs.length, 57);
  for (const slug of slugs) {
    const { problems } = loadAgent(slug);
    assert.deepEqual(problems, [], slug);
  }
});

test("every agent carries the four automatic checks and the human-review criterion, and no tools", () => {
  for (const slug of listAgentSlugs()) {
    const { def } = loadAgent(slug);
    assert.ok(def.completionCriteria.includes(PAL_HUMAN_REVIEW), slug);
    assert.deepEqual(def.allowedTools, [], slug);
    for (const c of Object.values(DRAFT_CRITERIA)) assert.ok(def.completionCriteria.includes(c), `${slug}: ${c}`);
  }
});

test("the three Rostr agents keep exactly the completion criteria of their legacy manifests (no drift until cutover)", () => {
  for (const slug of ["artist-bio", "social-content", "video-treatment"]) {
    const legacy = JSON.parse(readFileSync(join(REPO_ROOT, "agents", slug, "manifest.json"), "utf8")) as { skillName: string; completionCriteria: string[]; allowedTools: string[]; maxSteps: number };
    const { def } = loadAgent(slug);
    assert.deepEqual(def.completionCriteria, legacy.completionCriteria, slug);
    assert.deepEqual(def.skills.map((s) => s.id), [legacy.skillName], slug);
    assert.deepEqual(legacy.allowedTools, [], slug);
    assert.ok(legacy.maxSteps <= 12, slug);
  }
});

test("the migrated covenant text of a Rostr agent equals its legacy instructions.md", () => {
  const legacy = readFileSync(join(REPO_ROOT, "agents", "artist-bio", "instructions.md"), "utf8").trim();
  assert.equal(loadAgent("artist-bio").def.covenantBody, legacy);
});

test("skills that need tools are labeled, never silently runnable", () => {
  const dirSearch = loadAgent("booking-manager").def.skills.find((s) => s.id === "directory-search")!;
  assert.equal(dirSearch.maturity, "needs-tools");
  assert.equal(dirSearch.body, "");
  assert.ok(dirSearch.blockedBy.length > 0);
});

test("distribution-manager exists in both families and both survive with distinct slugs", () => {
  assert.equal(loadAgent("distribution-manager").def.population, "vertical");
  assert.equal(loadAgent("label-distribution-manager").def.population, "label-team");
});

test("Artie lists every vertical agent that reports to it as a sub-agent reference", () => {
  const artie = loadAgent("artist-success-orchestrator");
  const reports = listAgentSlugs().map((s) => loadAgent(s)).filter((l) => l.def.reportsTo === "artist-success-orchestrator").map((l) => l.slug);
  assert.equal(reports.length, 11);
  for (const r of reports) assert.ok(artie.def.subAgents.some((s) => s.kind === "reference" && s.ref === r), r);
  assert.ok(artie.def.subAgents.some((s) => s.kind === "local" && s.id === "onboarding-guide"));
});

test("registry.generated.ts is fresh", () => {
  execFileSync("npx", ["tsx", "scripts/build-registry.ts", "--check"], { cwd: CF_ROOT, stdio: "pipe" });
});

/* ---- the format is enforced: break a copy of a real agent and watch the loader object ---- */
function mutated(edit: (dir: string) => void): string[] {
  const root = mkdtempSync(join(tmpdir(), "agents-"));
  try {
    cpSync(join(CF_ROOT, "agents", "booking-manager"), join(root, "booking-manager"), { recursive: true });
    edit(join(root, "booking-manager"));
    return loadAgent("booking-manager", join(root, "booking-manager")).problems;
  } finally { rmSync(root, { recursive: true, force: true }); }
}
const patch = (dir: string, file: string, fn: (s: string) => string) => writeFileSync(join(dir, file), fn(readFileSync(join(dir, file), "utf8")));

test("the loader rejects broken packages", () => {
  const has = (problems: string[], re: RegExp) => assert.ok(problems.some((p) => re.test(p)), `expected /${re}/ in ${JSON.stringify(problems)}`);
  assert.deepEqual(mutated(() => {}), []);
  has(mutated((d) => patch(d, "covenant.md", (s) => s.replace("allowed_tools: []", "allowed_tools: [send_email]"))), /allowed_tools must be \[\]/);
  has(mutated((d) => patch(d, "covenant.md", (s) => s.replace("  - Artist reviews and approves the draft before using it\n", ""))), /human-review criterion/);
  has(mutated((d) => patch(d, "covenant.md", (s) => s.replace("mode: single-pass-draft", "mode: autonomous"))), /runtime.mode/);
  has(mutated((d) => patch(d, "covenant.md", (s) => s.replace("id: booking-manager", "id: other"))), /must equal folder name/);
  has(mutated((d) => rmSync(join(d, "sub-agents"), { recursive: true })), /missing sub-agents\/ directory/);
  has(mutated((d) => rmSync(join(d, "covenant.md"))), /missing covenant.md/);
  has(mutated((d) => rmSync(join(d, "evals", "evals.json"))), /missing evals\/evals.json/);
  has(mutated((d) => rmSync(join(d, "observability", "contract.json"))), /missing observability\/contract.json/);
  has(mutated((d) => patch(d, "state-index/index.json", (s) => s.replace('"retentionDays": 30', '"retentionDays": 3650'))), /state-index namespaces drifted/);
  has(mutated((d) => patch(d, "observability/contract.json", (s) => s.replace('"run_p95_ms": 60000', '"run_p95_ms": 600000'))), /only tighten/);
  has(mutated((d) => patch(d, "observability/contract.json", (s) => s.replace("platform-observability@1", "other@1"))), /must extend/);
  has(mutated((d) => patch(d, "knowledge-base/index.json", (s) => s.replace('"retrieval": "none"', '"retrieval": "vectorize"'))), /retrieval must be "none"/);
  has(mutated((d) => patch(d, "evals/evals.json", (s) => s.replace('"offline_pass_rate": 1', '"offline_pass_rate": 0.5'))), /offline_pass_rate must be 1/);
  has(mutated((d) => patch(d, "skills/directory-search/SKILL.md", (s) => s.replace("blocked_by:", "why:"))), /blocked_by is required/);
  has(mutated((d) => patch(d, "skills/booking-outreach/SKILL.md", (s) => s.replace("maturity: playbook", "maturity: maybe"))), /maturity must be/);
  has(mutated((d) => patch(d, "workflows/pipeline.json", (s) => s.replace("specified-not-executed", "single-pass"))), /only run-skill.json may be executable/);
  has(mutated((d) => patch(d, "covenant.md", (s) => s.replace("sub_agents:\n  - booking-safety-reviewer", "sub_agents:\n  - ghost\n  - booking-safety-reviewer"))), /no sub-agents\/ghost.md/);
});

test("the Agent Template instantiates into a valid agent (and is honestly not runnable yet)", () => {
  const root = mkdtempSync(join(tmpdir(), "tpl-"));
  try {
    const dir = createAgent("demo-agent", "Demo Agent", root);
    const { problems, def } = loadAgent("demo-agent", dir);
    assert.deepEqual(problems, []);
    assert.equal(def.skills[0].maturity, "template");
    assert.ok(!readdirSync(dir).includes("README.md"), "template README must not be copied into agents");
    assert.throws(() => createAgent("demo-agent", "Again", root), /already exists/);
    assert.throws(() => createAgent("Bad Slug", "x", root), /kebab-case/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
