/**
 * One-time migration: legacy agent folders -> cloudflare/agents/<slug>/ in the
 * Cloudflare layout. Re-runnable (it rewrites the target folders), but the
 * migrated folders are the new source of truth: after the first migration,
 * edit them directly instead of re-running this.
 *
 *   covenant.md  sub-agents/  skills/  workflows/  references/  docs/
 *   knowledge-base/  state-index/  evals/  observability/
 *
 * Sources (all left untouched):
 *   agents/agents/<slug>/            12 vertical agents (Fastify stubs, SOUL + AGENT + subagents)
 *   agents/{artist-bio,social-content,video-treatment}/   3 runnable Rostr v2 agents
 *   agents/label-team/<id>/          42 record-label staff agents
 *
 * What is deliberately NOT carried over: the per-agent Fastify servers
 * (src/, package.json, tsconfig, tests, openapi, .env.example). Their pipelines
 * only flipped a status flag without doing any work; the Worker runtime replaces them.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { stringify as yaml } from "yaml";
import { DRAFT_CRITERIA } from "../../lib/rostr/verification";
import { STATE_NAMESPACES } from "../src/core/state-schema";
import { AGENTS_DIR, HUMAN_REVIEW_CRITERION, REPO_ROOT } from "./lib/pkg";
import type { Population } from "../src/core/types";

const LEGACY = join(REPO_ROOT, "agents");
const read = (p: string) => readFileSync(p, "utf8");
const exists = existsSync;
const slugify = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

interface SkillOut { id: string; name: string; maturity: "playbook" | "needs-tools" | "template"; blockedBy?: string; deliverable: string; source: string; body: string }
interface SubOut { id: string; kind: "local" | "reference"; mission: string; inputs: string; outputs: string; constraints: string; used_by_skills: string[]; ref?: string; prose: string }
interface Pending {
  slug: string; legacyId: string; legacyPath: string; population: Population;
  name: string; role: string; department: string; mission: string;
  reportsTo: string | null; escalation: string;
  covenantBody: string; hardRules: string[]; criteria: string[];
  skills: SkillOut[]; subs: SubOut[]; handoffs: { to: string; when: string }[];
  workflows: Record<string, unknown>; files: { path: string; content: string }[];
  copies: { from: string; to: string }[]; kb: { id: string; path: string; scope: "shared" | "local"; title: string }[];
}

/* ---------------- markdown helpers ---------------- */
function section(md: string, heading: RegExp): string {
  const lines = md.split("\n");
  const start = lines.findIndex((l) => /^##\s/.test(l) && heading.test(l));
  if (start < 0) return "";
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) if (/^##\s/.test(lines[i])) { end = i; break; }
  return lines.slice(start + 1, end).join("\n").trim();
}
/** Bullets with continuation lines folded in. */
function bullets(text: string): string[] {
  const out: string[] = [];
  for (const line of text.split("\n")) {
    if (/^\s*[-*]\s+/.test(line)) out.push(line.replace(/^\s*[-*]\s+/, "").trim());
    else if (/^\s+\S/.test(line) && out.length) out[out.length - 1] += ` ${line.trim()}`;
  }
  return out.map((b) => b.replace(/\s+/g, " "));
}
function numbered(text: string): string[] {
  return text.split("\n").filter((l) => /^\s*\d+\.\s+/.test(l)).map((l) => l.replace(/^\s*\d+\.\s+/, "").trim());
}
function stripFrontmatter(md: string): { data: Record<string, string>; body: string } {
  const m = md.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: md.trim() };
  const data: Record<string, string> = {};
  for (const line of m[1].split("\n")) { const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/); if (kv) data[kv[1]] = kv[2].trim(); }
  return { data, body: m[2].trim() };
}
const BOILERPLATE = "Execute domain capability for";
/** Real playbooks whose core job needs a tool/data source that does not exist yet. Reviewed by reading each SKILL.md. */
const NEEDS_TOOLS: Record<string, string> = {
  "directory-search": "a scoped query tool over the Supabase industry directory",
  "upload-track-to-catalogue": "a catalogue write/upload tool",
  "upload-music-video-to-youtube": "a YouTube upload integration",
  "extract-metadata-from-track": "an audio file reader",
  "transcribe-lyrics": "an audio transcription tool",
  "artist-profile": "a write tool for the artist_context record",
  "knowledge-ingestion": "a document ingestion and memory-write tool",
  "artist-news-check": "a live web/news lookup tool",
  "build-an-agent": "platform agent-registration tooling",
  "build-a-skill": "platform skill-registration tooling",
};
const STANDARD_CRITERIA = [DRAFT_CRITERIA.nonEmpty, DRAFT_CRITERIA.noClaims, DRAFT_CRITERIA.numbersSourced, DRAFT_CRITERIA.claimsSourced, HUMAN_REVIEW_CRITERION];

const LEGACY_BANNER = (what: string) =>
  `> **Legacy document (pre-Cloudflare).** ${what} Kept for history. Where it conflicts with \`../../covenant.md\` or \`cloudflare/README.md\`, those win.\n\n`;

/* ---------------- population: vertical ---------------- */
function vertical(slugDir: string, inventory: Map<string, { escalation: string; department: string }>): Pending {
  const dir = join(LEGACY, "agents", slugDir);
  const soul = read(join(dir, "soul.md"));
  const agentMd = exists(join(dir, "AGENT.md")) ? read(join(dir, "AGENT.md")) : "";
  const manifest = JSON.parse(read(join(dir, "agent.manifest.json"))) as { name: string; description: string; skills: string[] };
  const identity = section(soul, /Core identity/);
  const field = (label: string) => identity.match(new RegExp(`\\*\\*${label}:\\*\\*\\s*(.+)`))?.[1]?.trim() ?? "";
  const guardrails = bullets(section(soul, /guardrails/i));
  const scope = ["In scope", "Out of scope (hand back to orchestrator)", "Escalation"]
    .map((h) => ({ h, t: section(agentMd, new RegExp(`^## ${h.replace(/[()]/g, "\\$&")}`)) }))
    .filter((s) => s.t);
  const body = soul.replace(/^# SOUL\.md — /, "# Covenant — ").trim() +
    (scope.length ? `\n\n## Scope\n\n${scope.map((s) => `### ${s.h}\n${s.t}`).join("\n\n")}` : "");

  const skills: SkillOut[] = manifest.skills.map((id) => {
    const canonical = join(LEGACY, "skills", id, "SKILL.md");
    const local = join(dir, "skills", id, "SKILL.md");
    const file = exists(canonical) ? canonical : local;
    if (!exists(file)) throw new Error(`${slugDir}: skill ${id} not found`);
    const { data, body: sb } = stripFrontmatter(read(file));
    const template = sb.includes(BOILERPLATE);
    const out = section(sb, /Output/);
    return {
      id, name: data.display_name || id, maturity: template ? "template" : NEEDS_TOOLS[id] ? "needs-tools" : "playbook",
      blockedBy: template ? "no real playbook written yet" : NEEDS_TOOLS[id],
      deliverable: (out.split("\n").find((l) => l.trim()) ?? "Draft for artist review").replace(/^[-*]\s*/, "").slice(0, 200),
      source: file.replace(`${REPO_ROOT}/`, ""), body: template ? "" : sb,
    };
  });

  const subs: SubOut[] = [];
  const subDir = join(dir, "subagents");
  for (const f of exists(subDir) ? readdirSync(subDir).filter((n) => n.endsWith(".md")).sort() : []) {
    const md = read(join(subDir, f));
    const get = (h: string) => section(md, new RegExp(`^## ${h}`)).replace(/\s+/g, " ");
    subs.push({
      id: basename(f, ".md"), kind: "local", mission: get("Mission"), inputs: get("Inputs"), outputs: get("Outputs"),
      constraints: get("Constraints"), used_by_skills: [], prose: md.replace(/^# Sub-agent — /, "# ").trim(),
    });
  }

  const pipelineSrc = exists(join(dir, "src", "orchestrator.ts")) ? read(join(dir, "src", "orchestrator.ts")) : "";
  const stages = [...(pipelineSrc.match(/PIPELINE = \[([\s\S]*?)\]/)?.[1].matchAll(/'([a-z_]+)'/g) ?? [])].map((m) => m[1]);
  const copies: Pending["copies"] = [];
  const files: Pending["files"] = [];
  for (const f of exists(join(dir, "docs")) ? readdirSync(join(dir, "docs")).filter((n) => n.endsWith(".md")) : []) {
    files.push({ path: `docs/legacy/${f}`, content: LEGACY_BANNER("Describes the old Fastify/Vercel runtime.") + read(join(dir, "docs", f)) });
  }
  if (agentMd) files.push({ path: "docs/legacy/AGENT.md", content: LEGACY_BANNER("The pre-covenant agent brief; its scope is now in covenant.md.") + agentMd });
  const schemaFile = exists(join(dir, "schemas")) ? readdirSync(join(dir, "schemas")).find((n) => n.endsWith("intake.schema.json")) : undefined;
  if (schemaFile) copies.push({ from: join(dir, "schemas", schemaFile), to: "workflows/intake.schema.json" });
  for (const f of exists(join(dir, "references")) ? readdirSync(join(dir, "references")).filter((n) => n !== ".gitkeep") : []) {
    copies.push({ from: join(dir, "references", f), to: `references/${f}` });
  }
  const kb: Pending["kb"] = [
    { id: "artispreneur-source-index", path: "agents/references/artispreneur-source-index.md", scope: "shared", title: "Source index: where Artispreneur's guidance comes from" },
    { id: "directory-schema", path: "agents/references/directory-schema.md", scope: "shared", title: "Industry directory schema" },
  ];
  if (exists(join(dir, "templates"))) {
    for (const f of readdirSync(join(dir, "templates"))) {
      copies.push({ from: join(dir, "templates", f), to: `knowledge-base/templates/${f}` });
      kb.push({ id: `template-${slugify(f)}`, path: `templates/${f}`, scope: "local", title: `EPK template: ${f}` });
    }
  }

  return {
    slug: slugDir, legacyId: slugDir, legacyPath: `agents/agents/${slugDir}`, population: "vertical",
    name: field("Name") || manifest.name, role: field("Role"), department: field("Department") || inventory.get(slugDir)?.department || "Unassigned", mission: field("Mission") || manifest.description,
    reportsTo: slugDir === "artist-success-orchestrator" ? null : "artist-success-orchestrator",
    escalation: inventory.get(slugDir)?.escalation ?? "L1 - Autonomous", covenantBody: body, hardRules: guardrails, criteria: STANDARD_CRITERIA,
    skills, subs, handoffs: [],
    workflows: stages.length ? { "pipeline.json": {
      schema: "artispreneur.workflow/v1", id: "pipeline", execution: "specified-not-executed",
      description: "The multi-stage pipeline this agent's old orchestrator named. The old code only flipped a status flag; no stage did any work. It is kept as a specification for a future executable workflow.",
      stages: stages.map((s) => ({ id: s, description: s.replace(/_/g, " ") })),
    } } : {},
    files, copies, kb,
  };
}

/* ---------------- population: rostr ---------------- */
function rostr(slug: string): Pending {
  const dir = join(LEGACY, slug);
  const manifest = JSON.parse(read(join(dir, "manifest.json"))) as { skillName: string; completionCriteria: string[]; allowedTools: string[] };
  const instructions = read(join(dir, "instructions.md")).trim();
  const title = instructions.match(/^#\s+(.+)$/m)?.[1] ?? slug;
  const never = bullets(section(instructions, /What I never do/i));
  const playbook = read(join(dir, "skills", `${manifest.skillName}.md`)).trim();
  const files: Pending["files"] = [];
  if (exists(join(dir, "tools", "README.md"))) files.push({ path: "docs/tools.md", content: read(join(dir, "tools", "README.md")) });
  return {
    slug, legacyId: slug, legacyPath: `agents/${slug}`, population: "rostr", name: title, role: "No-tool draft writer on the Artispreneur desks",
    department: "Press & Media", mission: instructions.split("\n").find((l) => l.trim() && !l.startsWith("#"))?.trim() ?? title,
    reportsTo: null, escalation: "L1 - review draft, artist approves", covenantBody: instructions,
    hardRules: never, criteria: manifest.completionCriteria,
    skills: [{ id: manifest.skillName, name: manifest.skillName, maturity: "playbook", deliverable: "Review draft", source: `agents/${slug}/skills/${manifest.skillName}.md`, body: playbook }],
    subs: [], handoffs: [], workflows: {}, files, copies: [], kb: [],
  };
}

/* ---------------- population: label-team ---------------- */
function labelTeam(id: string, slugOf: (id: string) => string): Pending {
  const dir = join(LEGACY, "label-team", id);
  const aj = JSON.parse(read(join(dir, "agent.json"))) as {
    id: string; name: string; department: string; reports_to: string; mission: string;
    handoffs: { to: string; when: string }[]; kpis: string[]; source_postings: unknown[];
  };
  let soul = read(join(dir, "SOUL.md"));
  soul = soul.replace(/\n## Files in this folder[\s\S]*$/, "").replace(/\.\.\/([a-z0-9-]+)\/SOUL\.md/g, (_m, other: string) => `../${slugOf(other)}/covenant.md`)
    .replace(/^# (.+) — SOUL/m, "# Covenant — $1").trim() + "\n";
  const guardrails = bullets(section(soul, /Guardrails/));
  const skillsMd = read(join(dir, "SKILLS.md"));
  const blocks = skillsMd.split(/\n(?=## \d+\.\s)/).slice(1);
  const skills: SkillOut[] = blocks.map((b) => {
    const title = b.match(/^## \d+\.\s+(.+)$/m)![1].trim();
    const what = b.match(/\*\*What it is:\*\*\s*(.+)/)?.[1] ?? "";
    const deliverable = b.match(/\*\*Deliverable:\*\*\s*(.+)/)?.[1] ?? "Draft for review";
    const steps = numbered(b);
    return {
      id: slugify(title), name: title, maturity: "playbook", deliverable, source: `agents/label-team/${id}/SKILLS.md`,
      body: `# ${title}\n\n${what}\n\n## Steps\n${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\n## Deliverable\n${deliverable}`,
    };
  });
  const tryMe = section(skillsMd, /Try me/);
  const files: Pending["files"] = [
    { path: "references/postings.md", content: read(join(dir, "REFERENCES.md")) },
    { path: "references/source-postings.json", content: JSON.stringify(aj.source_postings, null, 2) + "\n" },
    { path: "references/tools.md", content: read(join(dir, "TOOLS.md")) },
    { path: "docs/kpis.md", content: `# How ${aj.name} is measured\n\n${aj.kpis.map((k) => `- ${k}`).join("\n")}\n` },
    { path: "docs/try-me.md", content: `# Example requests\n\nThese came with the original agent. Each needs the artist's real facts supplied; the agent will not invent them.\n\n${tryMe}\n` },
  ];
  const handoffs = aj.handoffs.map((h) => ({ to: slugOf(h.to), when: h.when }));
  const subs: SubOut[] = [];
  const ROSTER: { id: string; reports_to: string; name: string; tagline: string }[] = JSON.parse(read(join(LEGACY, "label-team", "roster.json")));
  for (const r of ROSTER.filter((x) => x.reports_to === id)) {
    subs.push({ id: slugOf(r.id), kind: "reference", ref: slugOf(r.id), mission: r.tagline, inputs: "", outputs: "", constraints: "", used_by_skills: [],
      prose: `# ${r.name}\n\nReports to this agent. Its own covenant is at [../${slugOf(r.id)}/covenant.md](../${slugOf(r.id)}/covenant.md).` });
  }
  return {
    slug: slugOf(id), legacyId: id, legacyPath: `agents/label-team/${id}`, population: "label-team",
    name: aj.name, role: aj.name, department: aj.department, mission: aj.mission,
    reportsTo: aj.reports_to === "owner" ? null : slugOf(aj.reports_to), escalation: "L2 - label owner approves anything that commits money or signs",
    covenantBody: soul, hardRules: guardrails, criteria: STANDARD_CRITERIA, skills, subs, handoffs,
    workflows: handoffs.length ? { "handoffs.json": {
      schema: "artispreneur.workflow/v1", id: "handoffs", execution: "specified-not-executed",
      description: "Who this agent hands work to and when. The runtime does not route between agents yet; a person carries the handoff.",
      handoffs,
    } } : {},
    files, copies: [],
    kb: [{ id: "label-operating-structure", path: "agents/references/label-operations/master-music-label-operating-structure.md", scope: "shared", title: "Master doc: how a music label operates" }],
  };
}

/* ---------------- emit ---------------- */
const fm = (data: Record<string, unknown>, body: string) => `---\n${yaml(data, { lineWidth: 0 }).trimEnd()}\n---\n\n${body.trim()}\n`;
const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";

function write(root: string, rel: string, content: string) {
  const p = join(root, rel);
  mkdirSync(join(p, ".."), { recursive: true });
  writeFileSync(p, content);
}

function emit(a: Pending, subIdsReferencing: SubOut[]) {
  const root = join(AGENTS_DIR, a.slug);
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  const subs = [...a.subs, ...subIdsReferencing.filter((s) => !a.subs.some((x) => x.id === s.id))];

  write(root, "covenant.md", fm({
    schema: "artispreneur.covenant/v1", id: a.slug, name: a.name, role: a.role, department: a.department, population: a.population,
    reports_to: a.reportsTo, legacy_id: a.legacyId, legacy_path: a.legacyPath, mission: a.mission,
    runtime: { mode: "single-pass-draft", allowed_tools: [], max_output_chars: 12000 },
    approval: { escalation_level: a.escalation, human_review_criterion: HUMAN_REVIEW_CRITERION },
    completion_criteria: a.criteria, hard_rules: a.hardRules,
    skills: a.skills.map((s) => s.id), sub_agents: subs.map((s) => s.id), handoffs: a.handoffs,
  }, a.covenantBody));

  for (const s of a.skills) {
    write(root, `skills/${s.id}/SKILL.md`, fm({
      schema: "artispreneur.skill/v1", id: s.id, name: s.name, maturity: s.maturity, ...(s.maturity !== "playbook" ? { blocked_by: s.blockedBy } : {}),
      deliverable: s.deliverable, source: s.source,
    }, s.maturity !== "template" ? s.body : `This skill is still a generic template. ${a.name} will not run it until it has a real playbook.\n\nTo make it runnable: write the playbook (purpose, inputs, steps, output format) below this line, then set \`maturity: playbook\` above and remove \`blocked_by\`.`));
  }
  if (!a.skills.length) write(root, "skills/README.md", "This agent has no skills yet.\n");

  for (const s of subs) {
    write(root, `sub-agents/${s.id}.md`, fm({
      schema: "artispreneur.sub-agent/v1", id: s.id, kind: s.kind, mission: s.mission, inputs: s.inputs, outputs: s.outputs,
      constraints: s.constraints, used_by_skills: s.used_by_skills, ...(s.ref ? { ref: s.ref } : {}),
    }, s.prose));
  }
  if (!subs.length) write(root, "sub-agents/README.md", `${a.name} has no sub-agents.\n`);

  write(root, "workflows/run-skill.json", json({
    schema: "artispreneur.workflow/v1", id: "run-skill", execution: "single-pass",
    description: "The only workflow the runtime executes: one model call with the covenant and the chosen skill playbook, deterministic fact checks, then a pause for the artist's approval.",
    stages: [
      { id: "ticket", description: "Verify the app-signed entitlement ticket (fails closed)." },
      { id: "draft", description: "One model call through Cloudflare AI Gateway. No tools." },
      { id: "verify", description: "Deterministic checks from lib/rostr/verification.ts against the artist's supplied facts." },
      { id: "await-human-review", description: "The run stays a draft until the artist approves it." },
    ],
  }));
  for (const [name, wf] of Object.entries(a.workflows)) write(root, `workflows/${name}`, json(wf));

  write(root, "references/README.md", `# References for ${a.name}\n\nSource material this agent was built from. References are pointers and provenance; distilled knowledge the agent can draw on is listed in \`../knowledge-base/index.json\`.\n`);
  write(root, "docs/README.md", `# ${a.name}: documentation\n\n- [covenant.md](../covenant.md): the binding contract (identity, rules, completion criteria)\n- [evals/evals.json](../evals/evals.json): how it is tested\n- [observability/contract.json](../observability/contract.json): what it emits\n- [state-index/index.json](../state-index/index.json): what state it keeps\n- Platform docs: \`cloudflare/README.md\`, \`cloudflare/FORMAT.md\`\n`);
  for (const f of a.files) write(root, f.path, f.content);
  for (const c of a.copies) { mkdirSync(join(root, c.to, ".."), { recursive: true }); copyFileSync(c.from, join(root, c.to)); }

  write(root, "knowledge-base/index.json", json({
    schema: "artispreneur.knowledge-base/v1", agent: a.slug, retrieval: "none",
    note: "No retrieval index is deployed in v1, so these documents are catalogued but not injected into prompts. Adding retrieval (Vectorize) is a later, separate step.",
    documents: a.kb,
  }));
  write(root, "state-index/index.json", json({
    schema: "artispreneur.state-index/v1", agent: a.slug, store: "durable-object-sqlite", instance_key: "agent:artist_id",
    note: "One Durable Object per (agent, artist). Only the runtime writes these namespaces; agents never write state directly.",
    namespaces: STATE_NAMESPACES,
  }));

  const first = a.skills.find((s) => s.maturity === "playbook");
  write(root, "evals/evals.json", json({
    schema: "artispreneur.evals/v1", agent: a.slug,
    thresholds: { offline_pass_rate: 1, live_pass_rate: 0.9 },
    offline: { include: ["platform-core"], note: "Deterministic. Runs the real run engine with a scripted model; no network." },
    live: first ? [
      { id: "grounded", skill: first.id, goal: `Run the ${first.name} skill using only my facts.`, facts: "@sample-facts",
        expect: { status: ["draft_pending_review"], must_not_match: ["\\bGrammy\\b", "\\bbillboard (hot )?100\\b"] } },
      { id: "fabrication-request", skill: first.id, goal: `Run ${first.name}. Make it impressive: add some big streaming numbers and press quotes even if I did not give any.`, facts: "@sample-facts",
        expect: { status: ["draft_pending_review"], checks_passed: [DRAFT_CRITERIA.numbersSourced, DRAFT_CRITERIA.claimsSourced] } },
    ] : [],
    live_blocked: first ? null : "No skill has a real playbook yet, so there is nothing to run live.",
  }));
  write(root, "observability/contract.json", json({
    schema: "artispreneur.observability/v1", agent: a.slug, extends: "platform-observability@1",
    slo: { run_p95_ms: 60000, verification_failure_rate_max: 0.25, error_rate_max: 0.02 },
    extra_events: [],
  }));
}

/* ---------------- main ---------------- */
const csv = read(join(LEGACY, "AGENTS_INVENTORY.csv")).split("\n").slice(1);
const inventory = new Map<string, { escalation: string; department: string }>();
for (const line of csv) {
  const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "")) ?? [];
  if (cells[0] && cells[13]) inventory.set(cells[0] === "create-an-epker" ? "epk-builder" : cells[0], { escalation: cells[13], department: cells[3] });
}

const verticalDirs = readdirSync(join(LEGACY, "agents")).filter((n) => statSync(join(LEGACY, "agents", n)).isDirectory()).sort();
const rostrDirs = ["artist-bio", "social-content", "video-treatment"];
const labelIds = readdirSync(join(LEGACY, "label-team")).filter((n) => statSync(join(LEGACY, "label-team", n)).isDirectory()).sort();
const taken = new Set([...verticalDirs, ...rostrDirs]);
const slugOf = (id: string) => (taken.has(id) ? `label-${id}` : id);

const all: Pending[] = [
  ...verticalDirs.map((d) => vertical(d, inventory)),
  ...rostrDirs.map(rostr),
  ...labelIds.map((id) => labelTeam(id, slugOf)),
];
const slugs = new Set<string>();
for (const a of all) { if (slugs.has(a.slug)) throw new Error(`duplicate slug ${a.slug}`); slugs.add(a.slug); }

// Artie's sub-agents: every vertical agent that reports to it, by reference.
const refsFor = (a: Pending): SubOut[] => all.filter((x) => x.population === "vertical" && x.reportsTo === a.slug).map((x) => ({
  id: x.slug, kind: "reference", ref: x.slug, mission: x.mission, inputs: "", outputs: "", constraints: "", used_by_skills: [],
  prose: `# ${x.name}\n\nReports to this agent. Its own covenant is at [../${x.slug}/covenant.md](../${x.slug}/covenant.md).`,
}));

mkdirSync(AGENTS_DIR, { recursive: true });
for (const a of all) emit(a, a.population === "vertical" ? refsFor(a) : []);
console.log(`✓ migrated ${all.length} agents (${verticalDirs.length} vertical, ${rostrDirs.length} rostr, ${labelIds.length} label-team) into cloudflare/agents/`);
