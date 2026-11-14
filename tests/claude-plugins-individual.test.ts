import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CLAUDE_MARKETPLACE_NAME, ICON_SOURCE, ICON_TARGETS, PUBLIC_MCP_URL, SKILL_DESCRIPTION_MAX,
  buildIndividualClaudePlugins, deskAgentName, deskPluginName, deskSkillName, individualPluginSpecs,
  marketplaceManifest, skillPluginName,
} from "../lib/export/claude-plugin";
import { PUBLIC_SKILL_SLUGS } from "../lib/mcp/public";
import { DESK_KINDS } from "../lib/desks/config";

const ROOT = join(__dirname, "..");
const files = buildIndividualClaudePlugins();
const specs = individualPluginSpecs();
const fm = (md: string) => {
  const m = /^---\nname: ([^\n]+)\ndescription: ("(?:[^"\\]|\\.)*")\n---\n/.exec(md);
  assert.ok(m, "frontmatter");
  return { name: m[1], description: JSON.parse(m[2]) as string };
};

test("one plugin per public skill and per desk", () => {
  assert.equal(specs.length, 48 + 7);
  assert.equal(specs.filter((p) => p.kind === "skill").length, PUBLIC_SKILL_SLUGS.length);
  for (const slug of PUBLIC_SKILL_SLUGS) {
    const md = files[`plugins/${skillPluginName(slug)}/skills/${slug}/SKILL.md`];
    assert.ok(md, slug);
    const f = fm(md);
    assert.equal(f.name, slug);
    assert.ok(f.description.length <= SKILL_DESCRIPTION_MAX);
  }
  for (const k of DESK_KINDS) {
    const dir = `plugins/${deskPluginName(k)}`;
    assert.equal(fm(files[`${dir}/agents/${deskAgentName(k)}.md`]).name, deskAgentName(k));
    assert.equal(fm(files[`${dir}/skills/${deskSkillName(k)}/SKILL.md`]).name, deskSkillName(k));
  }
});

test("manifests and listings are searchable and directory-ready", () => {
  const names = new Set<string>();
  for (const p of specs) {
    const m = JSON.parse(files[`${p.dir}/.claude-plugin/plugin.json`]);
    assert.equal(m.name, p.name);
    assert.ok(!names.has(p.name)); names.add(p.name);
    assert.match(p.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(p.name.length <= 64);
    assert.doesNotMatch(p.name, /claude|anthropic|official/);
    assert.equal(m.author.name, "Artispreneur Inc.");
    assert.ok(m.license && m.version && m.displayName && m.description && m.keywords.length >= 3);
    for (const u of [m.homepage, m.documentationUrl, m.supportUrl, m.privacyPolicyUrl, m.termsOfServiceUrl]) assert.match(u, /^https:\/\//);
    assert.deepEqual(JSON.parse(files[`${p.dir}/.mcp.json`]), { mcpServers: { artispreneur: { type: "http", url: PUBLIC_MCP_URL } } });
    assert.ok(files[`${p.dir}/LICENSE`]);
    const words = files[`${p.dir}/README.md`].replace(/```[\s\S]*?```/g, "").split(/\s+/).filter(Boolean).length;
    assert.ok(words >= 40, `${p.name} README`);
    assert.ok(p.category && p.tags.length >= 3);
  }
  const mp = marketplaceManifest();
  assert.equal(mp.name, CLAUDE_MARKETPLACE_NAME);
  for (const p of specs) {
    const e = mp.plugins.find((x) => x.name === p.name) as Record<string, unknown> | undefined;
    assert.ok(e, p.name);
    assert.equal(e.source, `./${p.dir}`);
    assert.ok(e.description && e.category && e.displayName && (e.tags as string[]).length && (e.keywords as string[]).length);
  }
});

test("individual plugins are text-only, small, public-server only, no secrets", () => {
  for (const [path, content] of Object.entries(files)) {
    assert.match(path, /^plugins\/[a-z0-9-]+\/[A-Za-z0-9._/-]+$/);
    assert.ok(Buffer.byteLength(content) < 256 * 1024, path);
    assert.doesNotMatch(content, /\b(gh[opsu]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[abp]-|Bearer [A-Za-z0-9._-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY)/, path);
    assert.doesNotMatch(content, /\/api\/mcp\b|\/mcp\/account/, path);
    assert.doesNotMatch(content, /\b(npx|bunx|uvx|pipx run|uv run)\b/, path);
    assert.doesNotMatch(content, /undefined|\[object Object\]/, path);
  }
});

test("committed individual plugin files match the generator", () => {
  const icon = readFileSync(join(ROOT, ICON_SOURCE), "utf8");
  const expected: Record<string, string> = { ...files };
  for (const t of ICON_TARGETS()) expected[t] = icon;
  for (const [path, content] of Object.entries(expected)) {
    assert.ok(existsSync(join(ROOT, path)), `missing ${path}`);
    assert.equal(readFileSync(join(ROOT, path), "utf8"), content, `stale ${path}`);
  }
});
