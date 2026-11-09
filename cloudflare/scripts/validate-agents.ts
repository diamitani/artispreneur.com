/**
 * Validate every agent package against the Cloudflare agent format, plus the
 * cross-agent rules a single-package check cannot see.
 *
 *   npm run agents:validate
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { AGENTS_DIR, CF_ROOT, REPO_ROOT, listAgentSlugs, loadAgent, type LoadedAgent } from "./lib/pkg";

const problems: string[] = [];
const add = (slug: string, msg: string) => problems.push(`${slug}: ${msg}`);

const slugs = listAgentSlugs();
const loaded = new Map<string, LoadedAgent>(slugs.map((s) => [s, loadAgent(s)]));
for (const l of loaded.values()) for (const p of l.problems) add(l.slug, p);

// 1. Coverage: every legacy agent must have been migrated.
const LEGACY = join(REPO_ROOT, "agents");
const dirs = (p: string) => readdirSync(p).filter((n) => statSync(join(p, n)).isDirectory());
const expectedLegacy = new Set<string>([
  ...dirs(join(LEGACY, "agents")).map((d) => `agents/agents/${d}`),
  ...["artist-bio", "social-content", "video-treatment"].map((d) => `agents/${d}`),
  ...dirs(join(LEGACY, "label-team")).map((d) => `agents/label-team/${d}`),
]);
const migrated = new Set([...loaded.values()].map((l) => String(l.raw.covenant.legacy_path)).filter((p) => p !== "none"));
for (const path of expectedLegacy) if (!migrated.has(path)) add("coverage", `legacy agent ${path} has no migrated package`);
for (const path of migrated) if (!existsSync(join(REPO_ROOT, path))) add("coverage", `legacy_path ${path} does not exist`);

// 2. Cross-references.
const ids = new Set(slugs);
for (const l of loaded.values()) {
  const c = l.raw.covenant;
  if (typeof c.reports_to === "string") {
    if (!ids.has(c.reports_to)) add(l.slug, `reports_to ${c.reports_to} is not an agent`);
    else if (!loaded.get(c.reports_to)!.raw.subAgentIds.includes(l.slug)) add(l.slug, `${c.reports_to} reports no sub-agent entry for it`);
  }
  for (const h of l.raw.handoffs) if (!ids.has(h.to)) add(l.slug, `handoff target ${h.to} is not an agent`);
  for (const s of l.def.subAgents) if (s.kind === "reference" && !ids.has(s.ref ?? "")) add(l.slug, `sub-agent reference ${s.ref} is not an agent`);
  for (const sk of readdirSync(join(l.dir, "skills")).filter((d) => statSync(join(l.dir, "skills", d)).isDirectory())) {
    const raw = readFileSync(join(l.dir, "skills", sk, "SKILL.md"), "utf8");
    const src = raw.match(/^source:\s*(.+)$/m)?.[1];
    if (src && !existsSync(join(REPO_ROOT, src))) add(l.slug, `skill ${sk} source ${src} does not exist`);
  }
  // relative links in the covenant between agents must resolve
  const body = readFileSync(join(l.dir, "covenant.md"), "utf8");
  for (const m of body.matchAll(/\]\((\.\.\/[a-z0-9-]+)\/covenant\.md\)/g)) {
    if (!existsSync(join(AGENTS_DIR, m[1].slice(3), "covenant.md"))) add(l.slug, `covenant links to missing agent ${m[1]}`);
  }
}

// 3. Secret scan over everything we migrated or generated.
const SECRET = /\b(?:sk-[A-Za-z0-9_-]{20,}|pk-lf-[A-Za-z0-9-]{10,}|sk-lf-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}|xox[baprs]-[A-Za-z0-9-]{10,})\b/;
function walk(dir: string, fn: (file: string) => void) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    statSync(p).isDirectory() ? walk(p, fn) : fn(p);
  }
}
for (const root of [AGENTS_DIR, join(CF_ROOT, "contracts"), join(CF_ROOT, "evals"), join(CF_ROOT, "agent-template")]) {
  if (!existsSync(root)) continue;
  walk(root, (f) => { if (SECRET.test(readFileSync(f, "utf8"))) add("secrets", `possible secret in ${f.replace(`${REPO_ROOT}/`, "")}`); });
}

// 4. Population accounting.
const count = (pop: string) => [...loaded.values()].filter((l) => l.def.population === pop).length;
const summary = `${slugs.length} agents (${count("vertical")} vertical, ${count("rostr")} rostr, ${count("label-team")} label-team)`;

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  console.error(`\n✗ ${problems.length} problem(s) across ${summary}`);
  process.exit(1);
}
const playbooks = [...loaded.values()].flatMap((l) => l.def.skills);
console.log(`✓ ${summary} valid. Skills: ${playbooks.filter((s) => s.maturity === "playbook").length} runnable, ${playbooks.filter((s) => s.maturity === "needs-tools").length} blocked on tools, ${playbooks.filter((s) => s.maturity === "template").length} templates`);
