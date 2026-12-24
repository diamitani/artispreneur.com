import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AGENTS } from "../cloudflare/src/registry.generated";
import {
  ARTIE_SKILLS_MIGRATION, ALREADY_IN_ARTIE, SKIPPED_AGENTS, artieSeedRows, renderMigration,
} from "../scripts/build-artie-skills";
import { ARTIE_SKILL_TO_WORKER, artieWorkerRoute, cfAgentsWorkerConfig, specWorkerTarget } from "../lib/agents/cf-agents-worker";

const rows = artieSeedRows();

test("067_artie_worker_skills.sql is generated from cloudflare/agents and is fresh", () => {
  assert.equal(readFileSync(ARTIE_SKILLS_MIGRATION, "utf8"), renderMigration(rows),
    "run: npx tsx scripts/build-artie-skills.ts");
});

test("every seeded skill is a playbook skill on an artist-facing Worker agent", () => {
  assert.ok(rows.length >= 30, `expected the artist-facing skills, got ${rows.length}`);
  for (const r of rows) {
    const agent = AGENTS.find((a) => a.id === r.spec.worker.agent);
    assert.ok(agent, `${r.slug}: no Worker agent ${r.spec.worker.agent}`);
    assert.equal(agent!.population, "vertical", `${r.slug}: label-team agents are not the artist's team`);
    assert.ok(!SKIPPED_AGENTS[agent!.id], `${r.slug}: skipped agent`);
    const skill = agent!.skills.find((s) => s.id === r.spec.worker.skill);
    assert.equal(skill?.maturity, "playbook", `${r.slug}: must be a runnable playbook, not needs-tools`);
    assert.equal(r.slug, r.spec.worker.skill);
    assert.deepEqual(specWorkerTarget(r.spec.worker), r.spec.worker, `${r.slug}: target must pass the runtime check`);
  }
});

test("seeded rows stay draft-only, fact-bound and classifier-routed", () => {
  const original = new Set(Object.values(ALREADY_IN_ARTIE));
  const slugs = new Set<string>();
  for (const r of rows) {
    assert.ok(!slugs.has(r.slug), `duplicate ${r.slug}`);
    slugs.add(r.slug);
    assert.ok(!original.has(r.slug) && !ARTIE_SKILL_TO_WORKER[r.slug], `${r.slug} duplicates an original Artie skill`);
    assert.ok(r.name && r.description, `${r.slug}: name and description are what the planner reads`);
    assert.deepEqual(r.spec.keywords, [], `${r.slug}: no keyword routing (the misroute bug)`);
    assert.match(r.spec.instructions, /\[CONFIRM\]/);
    assert.match(r.spec.instructions, /nothing is sent, filed, published, signed or paid/);
    assert.ok(r.spec.instructions.length <= 6000);
  }
});

test("Artie routes a seeded skill to the Worker from spec.worker; bad data never routes", () => {
  const cfg = cfAgentsWorkerConfig({ CF_AGENTS_WORKER_ENABLED: "true", CF_AGENTS_WORKER_URL: "https://w.example.workers.dev", AGENTS_TICKET_SECRET: "s".repeat(40) });
  const base = { mode: "paid" as const, tier: "all_access", ownKey: false, cfg };
  assert.deepEqual(
    artieWorkerRoute({ ...base, skillSlug: "get-ein", specWorker: { agent: "legal-business-setup-agent", skill: "get-ein" } }),
    { agent: "legal-business-setup-agent", skill: "get-ein" },
  );
  assert.equal(artieWorkerRoute({ ...base, skillSlug: "get-ein" }), null, "no spec.worker, no map row: drafts in the app");
  assert.equal(artieWorkerRoute({ ...base, skillSlug: "x", specWorker: { agent: "../admin", skill: "get-ein" } }), null);
  assert.equal(artieWorkerRoute({ ...base, skillSlug: "x", specWorker: "legal-business-setup-agent" }), null);
  assert.equal(artieWorkerRoute({ ...base, ownKey: true, skillSlug: "get-ein", specWorker: { agent: "a", skill: "b" } }), null, "BYOK stays in the app");
  // The two original skills keep their map rows (their slugs differ from the Worker's).
  assert.deepEqual(artieWorkerRoute({ ...base, skillSlug: "artist-bio" }), { agent: "artist-bio", skill: "create-an-artist-bio" });
});
