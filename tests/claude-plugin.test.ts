import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  CLAUDE_PLUGIN_DIR, ICON_SOURCE, ICON_TARGET, PUBLIC_MCP_URL, SKILL_DESCRIPTION_MAX,
  buildClaudePlugin, deskAgentName, marketplaceManifest, mcpConfig, pluginManifest,
} from "../lib/export/claude-plugin";
import { PUBLIC_SKILL_SLUGS } from "../lib/mcp/public";
import { DESK_KINDS } from "../lib/desks/config";

const ROOT = join(__dirname, "..");
const files = buildClaudePlugin();
const inPlugin = (p: string) => files[`${CLAUDE_PLUGIN_DIR}/${p}`];

function frontmatter(md: string): Record<string, string> {
  const m = md.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(m, "missing YAML frontmatter");
  const out: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([a-z-]+): (.*)$/);
    assert.ok(kv, `unparsed frontmatter line: ${line}`);
    out[kv[1]] = kv[2].startsWith('"') ? JSON.parse(kv[2]) : kv[2];
  }
  return out;
}

test("every public skill ships as a Claude skill with valid frontmatter", () => {
  const skillPaths = Object.keys(files).filter((p) => p.endsWith("/SKILL.md"));
  assert.equal(skillPaths.length, PUBLIC_SKILL_SLUGS.length);
  assert.equal(skillPaths.length, 48);
  for (const slug of PUBLIC_SKILL_SLUGS) {
    const md = inPlugin(`skills/${slug}/SKILL.md`);
    assert.ok(md, `missing skill ${slug}`);
    const fm = frontmatter(md);
    assert.deepEqual(Object.keys(fm).sort(), ["description", "name"], slug);
    assert.equal(fm.name, slug, "name must match the folder");
    assert.match(fm.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(fm.name.length <= 64);
    assert.doesNotMatch(fm.name, /claude|anthropic/);
    assert.ok(fm.description.length > 20 && fm.description.length <= SKILL_DESCRIPTION_MAX, `${slug} description length ${fm.description.length}`);
    assert.doesNotMatch(fm.description, /[<>]/);
    assert.ok(md.split("\n").length < 500, `${slug} SKILL.md should stay under 500 lines`);
    assert.match(md, /## Playbook/);
    assert.match(md, /Do not send, post, publish, submit, file, register, sign or pay/);
  }
});

test("every desk ships as a Claude Code subagent", () => {
  const agentPaths = Object.keys(files).filter((p) => p.startsWith(`${CLAUDE_PLUGIN_DIR}/agents/`));
  assert.equal(agentPaths.length, DESK_KINDS.length);
  assert.equal(agentPaths.length, 7);
  for (const kind of DESK_KINDS) {
    const md = inPlugin(`agents/${deskAgentName(kind)}.md`);
    assert.ok(md, `missing agent for ${kind}`);
    const fm = frontmatter(md);
    assert.equal(fm.name, deskAgentName(kind));
    assert.doesNotMatch(fm.name, /:/);
    assert.ok(fm.description.length > 20);
    assert.match(md, /## Desk brief/);
    assert.match(md, /## Working in Claude/);
  }
  assert.equal(deskAgentName("main"), "home-base");
});

test("manifest, MCP config and marketplace follow the Claude plugin format", () => {
  const m = pluginManifest();
  assert.equal(m.name, "artispreneur");
  assert.match(m.version, /^\d+\.\d+\.\d+$/);
  assert.equal(m.author.name, "Artispreneur Inc.");
  for (const u of [m.homepage, m.documentationUrl, m.supportUrl, m.privacyPolicyUrl, m.termsOfServiceUrl]) assert.match(u, /^https:\/\/www\.artispreneur\.com\//);
  assert.ok(m.license);
  assert.equal(m.icon, "./assets/icon.svg");
  assert.equal(`${CLAUDE_PLUGIN_DIR}/${m.icon.slice(2)}`, ICON_TARGET);
  assert.ok(existsSync(join(ROOT, ICON_SOURCE)));
  assert.deepEqual(mcpConfig(), { mcpServers: { artispreneur: { type: "http", url: "https://www.artispreneur.com/mcp" } } });
  assert.equal(PUBLIC_MCP_URL, "https://www.artispreneur.com/mcp");
  const mp = marketplaceManifest();
  assert.equal(mp.plugins.length, 1 + 48 + 7, "bundle + one plugin per public skill and desk");
  assert.equal(mp.plugins[0].name, m.name, "entry name must equal the manifest name");
  assert.equal(mp.plugins[0].source, `./${CLAUDE_PLUGIN_DIR}`);
  assert.ok(files[".claude-plugin/marketplace.json"]);
});

test("plugin meets the directory's file rules and carries no secrets", () => {
  const paths = Object.keys(files).filter((p) => p.startsWith(`${CLAUDE_PLUGIN_DIR}/`));
  assert.ok(paths.length + 1 <= 512, "directory holds plugins over 512 files for review");
  const readme = inPlugin("README.md");
  const words = readme.replace(/```[\s\S]*?```/g, "").split(/\s+/).filter(Boolean).length;
  assert.ok(words >= 40, "README needs at least 40 words outside code blocks");
  assert.ok(inPlugin("LICENSE"));
  for (const [path, content] of Object.entries(files)) {
    assert.ok(Buffer.byteLength(content) < 256 * 1024, `${path} must stay under 256 KiB`);
    assert.doesNotMatch(content, /\b(gh[opsu]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[abp]-|Bearer [A-Za-z0-9._-]{20,})/, `${path} looks like it contains a credential`);
    assert.doesNotMatch(content, /\/api\/mcp\b|\/mcp\/account/, `${path} must point at the public server only`);
    assert.doesNotMatch(content, /\b(npx|bunx|uvx|pipx run|uv run)\b/, `${path} must not run package launchers`);
  }
  for (const p of paths) assert.match(p, /^[A-Za-z0-9._/-]+$/, `${p} has characters the directory rejects`);
});

test("committed plugin files match the generator (run scripts/build-claude-plugin.ts)", () => {
  const expected = { ...files, [ICON_TARGET]: readFileSync(join(ROOT, ICON_SOURCE), "utf8") };
  for (const [path, content] of Object.entries(expected)) {
    const full = join(ROOT, path);
    assert.ok(existsSync(full), `missing ${path}`);
    assert.equal(readFileSync(full, "utf8"), content, `stale ${path}`);
  }
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
    const full = join(dir, n);
    return statSync(full).isDirectory() ? walk(full) : [full.slice(ROOT.length + 1)];
  });
  for (const p of walk(join(ROOT, CLAUDE_PLUGIN_DIR))) assert.ok(p in expected, `unexpected file ${p}`);
});
