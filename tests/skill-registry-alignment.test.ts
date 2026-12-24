/**
 * Every Artist Shop skill is registered the same way everywhere: catalog
 * (what the shop and agent load), ROSTR registry contract (what Jev routes
 * and the harness runs), the YAML manifest it mirrors, the SKILL.md package,
 * and the public MCP allowlist. Drift here silently mis-routes skills.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import registry from "../lib/rostr/skill-registry.json";
import { getSkill, getSkills } from "../lib/skills/catalog";
import { DESK_KINDS } from "../lib/desks/config";
import { PUBLIC_SKILL_SLUGS } from "../lib/mcp/public";

const AGENT_FOLDERS = new Set(readdirSync("cloudflare/agents/artie/sub-agents").map((f) => f.replace(/\.md$/, "")));
const DESKS = new Set<string>(DESK_KINDS);

test("registry desks are the app's seven teams and owners are real agents", () => {
  for (const e of registry) {
    assert.ok(e.desk && DESKS.has(e.desk), `${e.id}: desk "${e.desk}" is not one of ${DESK_KINDS.join(", ")}`);
    assert.ok(e.owner && AGENT_FOLDERS.has(e.owner), `${e.id}: owner "${e.owner}" is not a specialist of the main agent`);
  }
});

test("registry contracts match the catalog for every shop skill", () => {
  for (const e of registry) {
    const s = getSkill(e.id);
    if (!s) continue; // internal-only contracts (royalty audits, news check)
    assert.equal(e.desk, s.desk, `${e.id}: registry desk vs catalog desk`);
    if (s.slug === e.id) assert.equal(e.title, s.name, `${e.id}: registry title vs shop name`);
  }
});

test("the YAML manifest and the JSON registry agree", () => {
  // Minimal reader for this file's flat "- id:" blocks (no YAML dependency).
  const src = readFileSync("agents/manifests/skill-registry.yaml", "utf8");
  const doc = {
    skills: src.split(/\n  - id: /).slice(1).map((block) => ({
      id: block.split("\n")[0].trim(),
      desk: block.match(/\n    desk: (\S+)/)?.[1],
      owner_agent: block.match(/\n    owner_agent: (\S+)/)?.[1],
    })),
  };
  const byId = new Map(registry.map((e) => [e.id, e]));
  assert.equal(doc.skills.length, registry.length);
  for (const y of doc.skills) {
    const j = byId.get(y.id);
    assert.ok(j, `${y.id} is in the YAML but not the JSON registry`);
    assert.equal(y.desk, j!.desk, `${y.id}: desk`);
    assert.equal(y.owner_agent, j!.owner, `${y.id}: owner`);
  }
});

test("every shop skill is fully registered and its playbook only calls tools it lists", () => {
  const ids = new Set(registry.map((e) => e.id));
  const NAMED_TOOLS = /\b(create_document|search_directory|create_video|get_epk_variant_spec|validate_epk|create_sub_agent|build_complete_epk|manage_contacts|find_app_actions|run_app_action|manage_submissions|plan_royalty_registration|ingest_catalog_audio|export_master_catalogue)\b/g;
  for (const s of getSkills()) {
    assert.ok(ids.has(s.slug), `${s.slug}: no registry contract`);
    const dir = path.join("agents/skills", s.slug);
    assert.ok(existsSync(path.join(dir, "SKILL.md")), `${s.slug}: SKILL.md missing`);
    assert.ok(existsSync(path.join(dir, "manifest.json")), `${s.slug}: manifest.json missing`);
    assert.ok(PUBLIC_SKILL_SLUGS.includes(s.slug), `${s.slug}: not in the public MCP allowlist`);
    for (const m of Array.from(s.playbook.matchAll(NAMED_TOOLS))) {
      // EPK names create_document only to forbid it (tests/skills-load: the
      // EPK skill must deliver through build_complete_epk, never a text doc).
      if (s.slug === "create-an-epk" && m[1] === "create_document") continue;
      assert.ok((s.tools as string[]).includes(m[1]), `${s.slug}: playbook names ${m[1]} but tools omit it`);
    }
  }
});
