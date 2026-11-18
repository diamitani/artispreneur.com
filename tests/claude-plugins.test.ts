import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  BUNDLE_NAME, DESK_SLUGS, LICENSE, MARKETPLACE_NAME, MCP_URL, PLUGINS_DIR,
  buildClaudePluginFiles, deskPluginName, pluginSpecs, publicSkills, skillPluginName,
} from "../lib/integrations/claude-plugins";
import { DESK_KINDS } from "../lib/desks/config";
import { PUBLIC_SKILL_SLUGS } from "../lib/mcp/public";

const files = buildClaudePluginFiles();
const root = `${PLUGINS_DIR}/plugins`;
const frontmatter = (md: string) => {
  const m = /^---\nname: ([^\n]+)\ndescription: ("(?:[^"\\]|\\.)*")\n---\n/.exec(md);
  assert.ok(m, "frontmatter");
  return { name: m[1], description: JSON.parse(m[2]) as string };
};

test("covers every public skill and desk", () => {
  assert.equal(publicSkills().length, PUBLIC_SKILL_SLUGS.length);
  assert.equal(PUBLIC_SKILL_SLUGS.length, 48);
  assert.equal(DESK_KINDS.length, 7);
  const specs = pluginSpecs();
  assert.equal(specs.length, 1 + 48 + 7);
  const bundleSkills = Array.from(files.keys()).filter((p) => p.startsWith(`${root}/${BUNDLE_NAME}/skills/`));
  const bundleAgents = Array.from(files.keys()).filter((p) => p.startsWith(`${root}/${BUNDLE_NAME}/agents/`));
  assert.equal(bundleSkills.length, 48 + 7);
  assert.equal(bundleAgents.length, 7);
  for (const slug of PUBLIC_SKILL_SLUGS) {
    assert.ok(files.has(`${root}/${BUNDLE_NAME}/skills/${slug}/SKILL.md`), slug);
    assert.ok(files.has(`${root}/${skillPluginName(slug)}/skills/${slug}/SKILL.md`), slug);
  }
  for (const k of DESK_KINDS) {
    assert.ok(files.has(`${root}/${deskPluginName(k)}/agents/${DESK_SLUGS[k]}.md`), k);
    assert.ok(files.has(`${root}/${deskPluginName(k)}/skills/${DESK_SLUGS[k]}-desk/SKILL.md`), k);
  }
});

test("committed files match the generator", () => {
  for (const [path, body] of Array.from(files)) {
    assert.ok(existsSync(path), `missing ${path}; run npm run claude-plugins:build`);
    assert.equal(readFileSync(path, "utf8"), body, `stale ${path}; run npm run claude-plugins:build`);
  }
});

test("skills and agents have valid frontmatter", () => {
  for (const [path, body] of Array.from(files)) {
    const skill = /\/skills\/([^/]+)\/SKILL\.md$/.exec(path);
    const agent = /\/agents\/([^/]+)\.md$/.exec(path);
    if (!skill && !agent) continue;
    const fm = frontmatter(body);
    assert.equal(fm.name, (skill ?? agent)![1], path);
    assert.match(fm.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(fm.name.length <= 64, path);
    assert.ok(fm.description.length > 40 && fm.description.length <= 1024, path);
    assert.doesNotMatch(body, /undefined|\[object Object\]/, path);
  }
});

test("manifests, READMEs and MCP config meet directory checks", () => {
  for (const p of pluginSpecs()) {
    const dir = `${root}/${p.name}`;
    const manifest = JSON.parse(files.get(`${dir}/.claude-plugin/plugin.json`)!);
    assert.equal(manifest.name, p.name);
    assert.match(p.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(p.name.length <= 64);
    assert.doesNotMatch(p.name, /claude|anthropic|official/);
    assert.equal(manifest.license, LICENSE);
    assert.equal(manifest.author.name, "Artispreneur Inc.");
    assert.ok(manifest.version && manifest.description && manifest.keywords.length);
    for (const k of ["homepage", "documentationUrl", "supportUrl", "privacyPolicyUrl", "termsOfServiceUrl"]) assert.match(manifest[k], /^https:\/\//);
    assert.ok(files.has(`${dir}/${manifest.icon.replace(/^\.\//, "")}`));
    const mcp = JSON.parse(files.get(`${dir}/.mcp.json`)!);
    assert.deepEqual(Object.values(mcp.mcpServers), [{ type: "http", url: MCP_URL }]);
    const words = files.get(`${dir}/README.md`)!.replace(/```[\s\S]*?```/g, "").split(/\s+/).filter(Boolean);
    assert.ok(words.length >= 40, `${p.name} README too short`);
    const own = Array.from(files.keys()).filter((f) => f.startsWith(`${dir}/`));
    assert.ok(own.length <= 512);
  }
});

test("marketplace catalogs list every plugin with metadata", () => {
  for (const [path, prefix] of [[".claude-plugin/marketplace.json", `./${root}`], [`${PLUGINS_DIR}/.claude-plugin/marketplace.json`, "./plugins"]] as const) {
    const m = JSON.parse(files.get(path)!);
    assert.equal(m.name, MARKETPLACE_NAME);
    assert.equal(m.owner.name, "Artispreneur Inc.");
    const names = m.plugins.map((e: { name: string }) => e.name);
    assert.equal(new Set(names).size, names.length);
    assert.deepEqual(names, pluginSpecs().map((p) => p.name));
    for (const e of m.plugins) {
      assert.equal(e.source, `${prefix}/${e.name}`);
      assert.ok(e.description && e.category && e.tags.length && e.keywords.length && e.displayName, e.name);
    }
  }
});

test("only text files, small, and no secrets", () => {
  const secret = /(sk-[A-Za-z0-9]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-|-----BEGIN [A-Z ]*PRIVATE KEY|Bearer\s+[A-Za-z0-9._-]{20,}|api[_-]?key\s*[:=]\s*["']?[A-Za-z0-9]{16,})/i;
  for (const [path, body] of Array.from(files)) {
    assert.match(path, /\.(md|json|svg)$/, path);
    assert.ok(Buffer.byteLength(body) < 256 * 1024, path);
    assert.doesNotMatch(body, secret, path);
    assert.doesNotMatch(path, /\.DS_Store|Thumbs\.db|\.env/);
  }
});
