import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { getMarketplaceSkillProducts } from "../lib/products";
import { PUBLIC_SKILL_SLUGS } from "../lib/mcp/public";
import { buildCatalog } from "../scripts/plugin/build-plugin-catalog";

const ROOT = join(import.meta.dirname, "..");
const PLUGIN = join(ROOT, "plugins", "artispreneur");
const read = (p: string) => readFileSync(p, "utf8");
const catalog = buildCatalog();
const bySlug = new Map(catalog.items.map((i) => [i.slug, i]));
const roster: { id: string }[] = JSON.parse(read(join(ROOT, "agents", "label-team", "roster.json")));
const labelSlug = (id: string) => (id.startsWith("label-") ? id : `label-${id}`);

test("catalog.json is fresh and counts add up", () => {
  assert.equal(read(join(PLUGIN, "catalog.json")), JSON.stringify(catalog, null, 2) + "\n");
  const c = catalog.counts;
  assert.equal(c.total, c.artistSkills + c.labelRoles + c.labelRouter + c.helpers);
  assert.equal(c.labelRouter, 1);
  assert.equal(c.helpers, 4);
});

test("every Artist Shop skill on the site ships in the plugin (no drift from lib/products.ts)", () => {
  const site = getMarketplaceSkillProducts().map((p) => p.slug).sort();
  const shipped = catalog.items.filter((i) => i.kind === "artist-skill").map((i) => i.slug).sort();
  assert.deepEqual(shipped, site);
});

test("every Label Team role ships, with every playbook, and nothing extra", () => {
  const expected = roster.map((r) => labelSlug(r.id)).sort();
  const shipped = catalog.items.filter((i) => i.kind === "label-role").map((i) => i.slug).sort();
  assert.deepEqual(shipped, expected);
  for (const r of roster) {
    const agent = JSON.parse(read(join(ROOT, "agents", "label-team", r.id, "agent.json"))) as { skills: string[] };
    const refs = readdirSync(join(PLUGIN, "skills", labelSlug(r.id), "references"));
    const playbooks = refs.filter((f) => /^\d{2}-/.test(f));
    assert.equal(playbooks.length, agent.skills.length, `${r.id}: playbook files vs agent.json skills`);
    assert.ok(refs.includes("tools.md") && refs.includes("sources.md"), `${r.id}: tools/sources`);
  }
});

test("every skill follows the spec: name matches folder, description under 1024, hand-offs and links resolve", () => {
  for (const item of catalog.items) {
    assert.match(item.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(item.slug.length <= 64);
    assert.ok(item.description.length > 0 && item.description.length <= 1024, item.slug);
    const text = read(join(PLUGIN, item.path));
    assert.match(text, new RegExp(`^---\\nname: ${item.slug}\\n`), item.slug);
    for (const m of Array.from(text.matchAll(/\]\((?!http)([^)#]+)\)/g))) {
      assert.ok(existsSync(join(PLUGIN, "skills", item.slug, m[1])), `${item.slug}: broken link ${m[1]}`);
    }
    const hand = text.split("## Hand-offs")[1]?.split("\n## ")[0] ?? "";
    for (const m of Array.from(hand.matchAll(/^- `([a-z0-9-]+)`/gm))) assert.ok(bySlug.has(m[1]), `${item.slug}: hand-off to unknown skill ${m[1]}`);
  }
});

test("README and SKILLS.md list every skill", () => {
  const readme = read(join(PLUGIN, "README.md"));
  const skills = read(join(PLUGIN, "SKILLS.md"));
  for (const item of catalog.items) {
    assert.ok(skills.includes(`skills/${item.slug}/SKILL.md`), `SKILLS.md missing ${item.slug}`);
    if (item.kind !== "helper") assert.ok(readme.includes(`\`${item.slug}\``), `README missing ${item.slug}`);
  }
});

test("plugin manifests parse and point at real files", () => {
  for (const f of [".claude-plugin/plugin.json", ".mcp.json", "mcp.json", "plugin.json"]) JSON.parse(read(join(PLUGIN, f)));
  const m = JSON.parse(read(join(PLUGIN, "plugin.json")));
  const ui = m.extensions["com.openai"].interface;
  for (const k of ["logo", "logoDark", "composerIcon", "composerIconDark"]) assert.ok(existsSync(join(PLUGIN, ui[k])), k);
  assert.equal(JSON.parse(read(join(PLUGIN, ".claude-plugin/plugin.json"))).version, catalog.version);
  const market = JSON.parse(read(join(ROOT, ".claude-plugin", "marketplace.json")));
  assert.equal(market.plugins[0].version, catalog.version);
  assert.ok(existsSync(join(ROOT, market.plugins[0].source, ".claude-plugin", "plugin.json")));
});

test("the public MCP still excludes label-team packs (separate allowlist decision)", () => {
  assert.ok(PUBLIC_SKILL_SLUGS.every((s) => !s.startsWith("label-")));
});

test("label-* skills are fresh against agents/label-team (regenerate with scripts/plugin/build_label_skills.py)", (t) => {
  const run = spawnSync("python3", ["-I", join(ROOT, "scripts", "plugin", "build_label_skills.py"), "--check"], { encoding: "utf8" });
  if (run.error) return t.skip("python3 not available");
  assert.equal(run.status, 0, run.stdout + run.stderr);
});
