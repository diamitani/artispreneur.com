/**
 * Rebuild every Artispreneur agent into ONE standard (the Studio agent).
 *
 *   npm run studio:build            write src/studio/agents.generated.ts
 *   npm run studio:build -- --check exit 1 if the committed file is stale
 *
 * Sources (read-only, never edited by this script):
 *   agents/agents/<slug>/       Artist Team (12): soul.md, AGENT.md, skills/, subagents/
 *   agents/label-team/<slug>/   Label Team (42):  SOUL.md, SKILLS.md, TOOLS.md, agent.json
 *   agents/label-team/roster.json  names, departments, who reports to whom
 *   agents/skills/<slug>/SKILL.md  the shared skill library (preferred over agent copies)
 *
 * The build FAILS (exit 1) when an agent is missing its soul or skills, a
 * hand-off or "reports to" points at an agent that does not exist, a skill
 * name breaks the Agent Skills spec, or an unverified directory count
 * survives sanitizing. Patrick's rule: no invented facts reach an artist.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const ROOT = join(import.meta.dirname, "..", "..", "..");
const ARTIST_DIR = join(ROOT, "agents", "agents");
const LABEL_DIR = join(ROOT, "agents", "label-team");
const SKILLS_DIR = join(ROOT, "agents", "skills");
const OUT = join(import.meta.dirname, "..", "src", "studio", "agents.generated.ts");

export interface StudioSkill {
  /** Agent Skills spec name: lowercase, digits, hyphens, ≤ 64 chars. */
  name: string;
  title: string;
  description: string;
  body: string;
  kind: "skill" | "specialist";
}
export interface StudioHandoff {
  to: string;
  when: string;
}
export interface StudioAgentDef {
  slug: string;
  name: string;
  team: "artist" | "label";
  department: string;
  reportsTo: string | null;
  tagline: string;
  mission: string;
  soul: string;
  operating: string;
  skills: StudioSkill[];
  handoffs: StudioHandoff[];
  realWorldTools: string[];
  kpis: string[];
  sources: { company: string; role: string; url: string }[];
}

// ---------------------------------------------------------------- helpers

const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const dirs = (p: string) => readdirSync(p).filter((n) => statSync(join(p, n)).isDirectory()).sort();

export function slugify(text: string): string {
  return text.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/, "");
}

export function stripFrontmatter(md: string): { meta: Record<string, string>; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(md);
  if (!m) return { meta: {}, body: md.trim() };
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (kv) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, "").trim();
  }
  return { meta, body: md.slice(m[0].length).trim() };
}

/** Text of a "## Heading" section (until the next ## heading). */
export function section(md: string, heading: RegExp): string {
  const lines = md.split("\n");
  const start = lines.findIndex((l) => /^##\s/.test(l) && heading.test(l.replace(/^##\s+/, "")));
  if (start === -1) return "";
  const end = lines.findIndex((l, i) => i > start && /^##\s/.test(l));
  return lines.slice(start + 1, end === -1 ? undefined : end).join("\n").trim();
}

/** Unverified directory sizes ("41k directory") are claims nobody has
 * re-derived. The plan's open question (53,612 vs 76K) is still open, so
 * agents never state a count. */
export function sanitize(text: string): string {
  return text
    .replace(/\bthe\s+\d[\d,.]*\s*[kK]?\+?\s+directory\b/g, "the Artispreneur directory")
    .replace(/\b\d[\d,.]*\s*[kK]?\+?\s+((?:verified\s+)?(?:music[- ]industry\s+)?(?:directory|listings))\b/g, "$1");
}
export const UNVERIFIED_COUNT = /\b\d[\d,.]*\s*[kK]\+?\s+(?:\w+\s+){0,3}(?:directory|listings|contacts)\b|\b(?:41,810|53,612|76,?000)\b/;

const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function firstParagraph(md: string): string {
  return md.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !p.startsWith("#") && !p.startsWith("|")) ?? "";
}

function oneLine(text: string, max = 240): string {
  const t = text.replace(/[*_`>#]/g, "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

// ---------------------------------------------------------- shared skills

function sharedSkill(name: string): StudioSkill | null {
  // A skill whose live SKILL.md is gated to isolated/preview runtimes keeps
  // its last production-verified text in SKILL.production.md. Studio (the
  // production agent runtime) compiles the pinned variant; the live source
  // stays free to iterate until its release is verified.
  const pinned = join(SKILLS_DIR, name, "SKILL.production.md");
  const file = existsSync(pinned) ? pinned : join(SKILLS_DIR, name, "SKILL.md");
  if (!existsSync(file)) return null;
  return skillFromFile(name, read(file));
}

function skillFromFile(name: string, md: string): StudioSkill {
  const { meta, body } = stripFrontmatter(md);
  const title = meta.display_name || meta.name || name;
  const purpose = section(body, /^purpose/i) || section(body, /^what it is/i) || firstParagraph(body);
  const when = section(body, /^when to use|^trigger/i);
  const description = oneLine(`${title}: ${purpose}${when ? ` Use when: ${when}` : ""}`, 400);
  return { name, title, description, body: sanitize(body), kind: "skill" };
}

// ------------------------------------------------------------ artist team

function identityField(soul: string, field: string): string {
  const m = new RegExp(`\\*\\*${field}:\\*\\*\\s*(.+)`).exec(soul);
  return m ? m[1].trim() : "";
}

function artistAgent(slug: string): StudioAgentDef {
  const dir = join(ARTIST_DIR, slug);
  const soul = sanitize(read(join(dir, "soul.md")));
  const agentMd = existsSync(join(dir, "AGENT.md")) ? sanitize(read(join(dir, "AGENT.md"))) : "";
  const name = identityField(soul, "Name") || slug;
  const skills: StudioSkill[] = [];
  const skillDir = join(dir, "skills");
  for (const s of existsSync(skillDir) ? dirs(skillDir) : []) {
    const own = join(skillDir, s, "SKILL.md");
    const skill = sharedSkill(s) ?? (existsSync(own) ? skillFromFile(s, read(own)) : null);
    if (skill) skills.push(skill);
  }
  // "## Skills owned" in AGENT.md is the agent's own claim on a shared skill
  // (agents/skills/<slug>). Honor it even when no skills/<slug> folder exists,
  // so a shared skill is never orphaned (that had left create-an-epk,
  // create-an-artist-bio and royalty-readiness unreachable).
  for (const m of section(agentMd, /^skills owned/i).matchAll(/^-\s*`([a-z0-9-]+)`/gim)) {
    if (skills.some((s) => s.name === m[1])) continue;
    const owned = sharedSkill(m[1]);
    if (owned) skills.push(owned);
  }
  const subDir = join(dir, "subagents");
  for (const f of existsSync(subDir) ? readdirSync(subDir).filter((n) => n.endsWith(".md")).sort() : []) {
    const md = sanitize(read(join(subDir, f)));
    const title = (/^#\s+(?:Sub-agent\s+—\s+)?(.+)$/m.exec(md)?.[1] ?? basename(f, ".md")).trim();
    const mission = section(md, /^mission/i);
    skills.push({
      name: slugify(`specialist-${basename(f, ".md")}`),
      title: `${title} (specialist)`,
      description: oneLine(`${title}: ${mission || firstParagraph(md)}`, 400),
      body: md,
      kind: "specialist",
    });
  }
  const reports = section(agentMd, /^reports to/i);
  const reportsTo = slug === "artist-success-orchestrator" ? null : /orchestrator/i.test(reports) ? "artist-success-orchestrator" : null;
  const handoffs: StudioHandoff[] = [];
  for (const m of section(agentMd, /^out of scope/i).matchAll(/^-\s*(.+?)\s*\(hand to ([a-z0-9-]+)\)/gim)) {
    handoffs.push({ to: m[2], when: m[1].trim() });
  }
  if (reportsTo) handoffs.push({ to: reportsTo, when: "Anything outside this agent's scope, or a plan that spans several agents" });
  const mission = identityField(soul, "Mission") || section(agentMd, /^mission/i);
  return {
    slug,
    name,
    team: "artist",
    department: identityField(soul, "Department") || "Artist Team",
    reportsTo,
    tagline: oneLine(section(agentMd, /^mission/i) || mission, 160),
    mission: oneLine(mission, 400),
    soul,
    operating: agentMd,
    skills,
    handoffs,
    realWorldTools: [],
    kpis: [],
    sources: [],
  };
}

// ------------------------------------------------------------- label team

interface LabelJson {
  id: string;
  name: string;
  department: string;
  reports_to: string;
  mission: string;
  tools?: string[];
  handoffs?: { to: string; when: string }[];
  kpis?: string[];
  source_postings?: { company: string; role: string; url: string }[];
}
interface RosterEntry {
  id: string;
  tagline: string;
}

function labelSkills(md: string): StudioSkill[] {
  const out: StudioSkill[] = [];
  const parts = md.split(/\n(?=##\s+\d+\.\s)/);
  for (const part of parts) {
    const m = /^##\s+\d+\.\s+(.+)$/m.exec(part);
    if (!m) continue;
    const title = m[1].trim();
    const what = /\*\*What it is:\*\*\s*(.+)/.exec(part)?.[1] ?? "";
    out.push({ name: slugify(title), title, description: oneLine(`${title}: ${what}`, 400), body: sanitize(part.trim()), kind: "skill" });
  }
  return out;
}

/** Label Team slugs that collide with Artist Team slugs get a "label-"
 * prefix. References inside the Label Team are renamed to match. */
export const LABEL_RENAMES: Record<string, string> = { "distribution-manager": "label-distribution-manager" };
const labelSlug = (s: string) => LABEL_RENAMES[s] ?? s;

function labelAgent(slug: string, roster: Map<string, RosterEntry>): StudioAgentDef {
  const dir = join(LABEL_DIR, slug);
  const meta = JSON.parse(read(join(dir, "agent.json"))) as LabelJson;
  const soul = sanitize(read(join(dir, "SOUL.md")));
  const tools = existsSync(join(dir, "TOOLS.md")) ? sanitize(read(join(dir, "TOOLS.md"))) : "";
  const operating = [section(tools, /^inputs i need/i) && `## Inputs I need from you\n${section(tools, /^inputs i need/i)}`,
    section(tools, /^outputs i produce/i) && `## Outputs I produce\n${section(tools, /^outputs i produce/i)}`,
    section(tools, /^starter stack/i) && `## Zero-budget starter stack\n${section(tools, /^starter stack/i)}`]
    .filter(Boolean).join("\n\n");
  return {
    slug: labelSlug(slug),
    name: meta.name,
    team: "label",
    department: meta.department,
    reportsTo: meta.reports_to === "owner" ? null : labelSlug(meta.reports_to),
    tagline: oneLine(roster.get(slug)?.tagline ?? meta.mission, 160),
    mission: oneLine(meta.mission, 400),
    soul,
    operating,
    skills: labelSkills(read(join(dir, "SKILLS.md"))),
    handoffs: (meta.handoffs ?? []).map((h) => ({ to: labelSlug(h.to), when: h.when })),
    realWorldTools: meta.tools ?? [],
    kpis: meta.kpis ?? [],
    sources: meta.source_postings ?? [],
  };
}

// --------------------------------------------------------------- compile

export function compile(): { agents: StudioAgentDef[]; problems: string[] } {
  const problems: string[] = [];
  const agents: StudioAgentDef[] = [];
  for (const slug of dirs(ARTIST_DIR)) {
    try {
      agents.push(artistAgent(slug));
    } catch (err) {
      problems.push(`agents/agents/${slug}: ${err instanceof Error ? err.message : err}`);
    }
  }
  const roster = new Map((JSON.parse(read(join(LABEL_DIR, "roster.json"))) as RosterEntry[]).map((r) => [r.id, r]));
  for (const slug of dirs(LABEL_DIR)) {
    try {
      agents.push(labelAgent(slug, roster));
    } catch (err) {
      problems.push(`agents/label-team/${slug}: ${err instanceof Error ? err.message : err}`);
    }
  }
  problems.push(...validate(agents));
  return { agents, problems };
}

export function validate(agents: StudioAgentDef[]): string[] {
  const problems: string[] = [];
  const slugs = new Set<string>();
  for (const a of agents) {
    const where = `${a.team}/${a.slug}`;
    if (slugs.has(a.slug)) problems.push(`${where}: duplicate slug`);
    slugs.add(a.slug);
    if (!SKILL_NAME.test(a.slug)) problems.push(`${where}: slug is not kebab-case`);
    if (!a.name.trim()) problems.push(`${where}: missing name`);
    if (a.soul.trim().length < 200) problems.push(`${where}: soul is missing or too short`);
    if (!a.mission.trim()) problems.push(`${where}: missing mission`);
    if (a.skills.length === 0) problems.push(`${where}: no skills`);
    const names = new Set<string>();
    for (const s of a.skills) {
      if (!SKILL_NAME.test(s.name) || s.name.length > 64) problems.push(`${where}: skill "${s.name}" breaks the Agent Skills name rules`);
      if (names.has(s.name)) problems.push(`${where}: duplicate skill "${s.name}"`);
      names.add(s.name);
      if (!s.description.trim() || !s.body.trim()) problems.push(`${where}: skill "${s.name}" is empty`);
    }
    for (const text of [a.soul, a.operating, a.mission, a.tagline, ...a.skills.map((s) => s.body)]) {
      const hit = UNVERIFIED_COUNT.exec(text);
      if (hit) problems.push(`${where}: unverified count survives sanitizing: "${hit[0]}"`);
    }
  }
  for (const a of agents) {
    if (a.reportsTo && !slugs.has(a.reportsTo)) problems.push(`${a.team}/${a.slug}: reports to unknown agent "${a.reportsTo}"`);
    for (const h of a.handoffs) if (!slugs.has(h.to)) problems.push(`${a.team}/${a.slug}: hand-off to unknown agent "${h.to}"`);
  }
  return problems;
}

export function render(agents: StudioAgentDef[]): string {
  return [
    "// GENERATED by scripts/build-studio-agents.ts from agents/agents, agents/label-team and agents/skills.",
    "// Do not edit by hand. Edit the agent folders, then run: npm run studio:build",
    'import type { StudioAgentDef } from "./catalog";',
    "",
    `export const STUDIO_AGENTS: readonly StudioAgentDef[] = ${JSON.stringify(agents, null, 1)};`,
    "",
  ].join("\n");
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  const { agents, problems } = compile();
  if (problems.length) {
    console.error(`✗ ${problems.length} problem(s):\n  ${problems.join("\n  ")}`);
    process.exit(1);
  }
  const out = render(agents);
  const team = (t: string) => agents.filter((a) => a.team === t).length;
  const skills = agents.reduce((n, a) => n + a.skills.length, 0);
  if (process.argv.includes("--check")) {
    const current = existsSync(OUT) ? read(OUT) : "";
    if (current !== out) {
      console.error("✗ src/studio/agents.generated.ts is stale. Run: npm run studio:build");
      process.exit(1);
    }
    console.log(`✓ ${agents.length} agents up to date`);
  } else {
    writeFileSync(OUT, out);
    console.log(`✓ ${agents.length} agents (${team("artist")} Artist Team, ${team("label")} Label Team), ${skills} skills → src/studio/agents.generated.ts`);
  }
}
