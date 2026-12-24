/**
 * Loads one agent package (cloudflare/agents/<slug>/) from disk, validates its
 * shape, and converts it to the runtime's AgentDef. Shared by the registry
 * builder, the validator and the offline eval runner so they cannot disagree
 * about what a valid agent is.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import { BASE_CONTRACT } from "../../src/core/observability";
import { STATE_NAMESPACES } from "../../src/core/state-schema";
import type { AgentDef, Population, SkillDef, SubAgentBrief } from "../../src/core/types";

export const CF_ROOT = join(import.meta.dirname, "..", "..");
export const AGENTS_DIR = join(CF_ROOT, "agents");
export const REPO_ROOT = join(CF_ROOT, "..");

export const HUMAN_REVIEW_CRITERION = "Artist reviews and approves the draft before using it";
export const REQUIRED_DIRS = [
  "sub-agents", "skills", "workflows", "references", "docs", "knowledge-base", "state-index", "evals", "observability",
] as const;
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const POPULATIONS: readonly Population[] = ["vertical", "rostr", "label-team"];

export function splitFrontmatter(text: string, file: string): { data: Record<string, unknown>; body: string } {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing YAML frontmatter`);
  const data = parseYaml(m[1]);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(`${file}: frontmatter must be a mapping`);
  return { data: data as Record<string, unknown>, body: m[2].trim() };
}

const str = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const strList = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string" && x.trim().length > 0);

export interface LoadedAgent {
  slug: string;
  dir: string;
  def: AgentDef;
  problems: string[];
  /** Raw, for validators that need more than AgentDef carries. */
  raw: {
    covenant: Record<string, unknown>;
    handoffs: { to: string; when: string }[];
    legacyId: string;
    subAgentIds: string[];
    skillIds: string[];
  };
}

function readJson(path: string, problems: string[], label: string): Record<string, unknown> | null {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
  } catch (err) {
    problems.push(`${label}: ${err instanceof Error ? err.message : "unreadable"}`);
    return null;
  }
}

export function listAgentSlugs(dir = AGENTS_DIR): string[] {
  return readdirSync(dir).filter((n) => statSync(join(dir, n)).isDirectory()).sort();
}

export function loadAgent(slug: string, dir = join(AGENTS_DIR, slug)): LoadedAgent {
  const problems: string[] = [];
  const fail = (m: string) => problems.push(m);
  if (!SLUG_RE.test(slug)) fail("folder name must be a kebab-case slug");
  for (const d of REQUIRED_DIRS) {
    if (!existsSync(join(dir, d)) || !statSync(join(dir, d)).isDirectory()) fail(`missing ${d}/ directory`);
  }
  if (!existsSync(join(dir, "covenant.md"))) {
    fail("missing covenant.md");
    return emptyLoaded(slug, dir, problems);
  }
  const { data: c, body: covenantBody } = splitFrontmatter(readFileSync(join(dir, "covenant.md"), "utf8"), `${slug}/covenant.md`);

  if (c.schema !== "artispreneur.covenant/v1") fail('covenant schema must be "artispreneur.covenant/v1"');
  if (c.id !== slug) fail(`covenant id "${String(c.id)}" must equal folder name`);
  for (const k of ["name", "role", "department", "mission", "legacy_id", "legacy_path"] as const) {
    if (!str(c[k])) fail(`covenant ${k} is required`);
  }
  if (!POPULATIONS.includes(c.population as Population)) fail(`covenant population must be one of ${POPULATIONS.join(", ")}`);
  if (c.reports_to !== null && !str(c.reports_to)) fail("covenant reports_to must be a slug or null");

  const runtime = (c.runtime ?? {}) as Record<string, unknown>;
  if (runtime.mode !== "single-pass-draft") fail('runtime.mode must be "single-pass-draft" (the only execution mode in v1)');
  if (!Array.isArray(runtime.allowed_tools) || runtime.allowed_tools.length !== 0) {
    fail("runtime.allowed_tools must be [] until tool files ship (AGENTS.md hard rule)");
  }
  const maxOut = runtime.max_output_chars;
  if (!Number.isInteger(maxOut) || (maxOut as number) < 1 || (maxOut as number) > 12000) fail("runtime.max_output_chars must be an integer 1-12000");
  if (runtime.model !== undefined && !str(runtime.model)) fail("runtime.model must be a string when set");

  const approval = (c.approval ?? {}) as Record<string, unknown>;
  if (!str(approval.escalation_level)) fail("approval.escalation_level is required");
  if (approval.human_review_criterion !== HUMAN_REVIEW_CRITERION) fail("approval.human_review_criterion must be the platform human-review criterion");

  const criteria = c.completion_criteria;
  if (!strList(criteria) || !criteria.length) fail("completion_criteria must be a non-empty string list");
  else {
    if (new Set(criteria).size !== criteria.length) fail("completion_criteria must be unique");
    if (!criteria.includes(HUMAN_REVIEW_CRITERION)) fail("completion_criteria must include the human-review criterion");
  }
  if (!strList(c.hard_rules) || !(c.hard_rules as string[]).length) fail("hard_rules must be a non-empty string list");

  // skills
  const skills: SkillDef[] = [];
  const skillIds = strList(c.skills) ? c.skills : [];
  if (!strList(c.skills)) fail("covenant skills must be a string list");
  for (const id of skillIds) {
    const f = join(dir, "skills", id, "SKILL.md");
    if (!existsSync(f)) { fail(`skill ${id} has no skills/${id}/SKILL.md`); continue; }
    try {
      const { data, body } = splitFrontmatter(readFileSync(f, "utf8"), `skills/${id}/SKILL.md`);
      if (data.schema !== "artispreneur.skill/v1") fail(`skill ${id}: schema must be artispreneur.skill/v1`);
      if (data.id !== id) fail(`skill ${id}: frontmatter id mismatch`);
      if (!str(data.name)) fail(`skill ${id}: name required`);
      if (!["playbook", "needs-tools", "template"].includes(String(data.maturity))) fail(`skill ${id}: maturity must be playbook, needs-tools or template`);
      if (data.maturity !== "playbook" && !str(data.blocked_by)) fail(`skill ${id}: blocked_by is required for ${String(data.maturity)} skills`);
      if (!str(data.source)) fail(`skill ${id}: source required`);
      if (data.maturity === "playbook" && body.length < 40) fail(`skill ${id}: playbook body is empty`);
      const maturity = data.maturity === "playbook" || data.maturity === "needs-tools" ? data.maturity : "template";
      skills.push({
        id, name: String(data.name), maturity, blockedBy: typeof data.blocked_by === "string" ? data.blocked_by : "",
        deliverable: typeof data.deliverable === "string" ? data.deliverable : "",
        body: maturity === "playbook" ? body : "",
      });
    } catch (err) { fail(err instanceof Error ? err.message : String(err)); }
  }
  for (const d of existsSync(join(dir, "skills")) ? readdirSync(join(dir, "skills")) : []) {
    if (statSync(join(dir, "skills", d)).isDirectory() && !skillIds.includes(d)) fail(`skills/${d} is not listed in covenant skills`);
  }

  // sub-agents
  const subAgents: SubAgentBrief[] = [];
  const subIds = strList(c.sub_agents) ? c.sub_agents : [];
  if (!strList(c.sub_agents) && !(Array.isArray(c.sub_agents) && c.sub_agents.length === 0)) fail("covenant sub_agents must be a string list");
  for (const id of subIds) {
    const f = join(dir, "sub-agents", `${id}.md`);
    if (!existsSync(f)) { fail(`sub-agent ${id} has no sub-agents/${id}.md`); continue; }
    try {
      const { data, body } = splitFrontmatter(readFileSync(f, "utf8"), `sub-agents/${id}.md`);
      if (data.schema !== "artispreneur.sub-agent/v1") fail(`sub-agent ${id}: schema must be artispreneur.sub-agent/v1`);
      if (data.id !== id) fail(`sub-agent ${id}: frontmatter id mismatch`);
      if (data.kind !== "local" && data.kind !== "reference") fail(`sub-agent ${id}: kind must be local or reference`);
      if (data.kind === "reference" && !str(data.ref)) fail(`sub-agent ${id}: reference needs ref`);
      for (const k of ["mission", "inputs", "outputs", "constraints"] as const) {
        if (data.kind === "local" && !str(data[k])) fail(`sub-agent ${id}: ${k} required`);
      }
      const used = Array.isArray(data.used_by_skills) ? (data.used_by_skills as string[]) : [];
      for (const u of used) if (!skillIds.includes(u)) fail(`sub-agent ${id}: used_by_skills names unknown skill ${u}`);
      subAgents.push({
        id, kind: data.kind === "reference" ? "reference" : "local", mission: String(data.mission ?? ""),
        inputs: String(data.inputs ?? ""), outputs: String(data.outputs ?? ""), constraints: String(data.constraints ?? ""),
        usedBySkills: used, ref: typeof data.ref === "string" ? data.ref : undefined,
        ...(data.specialist === true ? { specialist: { name: String(data.name ?? id), body } } : {}),
      });
    } catch (err) { fail(err instanceof Error ? err.message : String(err)); }
  }

  const handoffs = Array.isArray(c.handoffs) ? (c.handoffs as { to: string; when: string }[]) : [];
  for (const h of handoffs) if (!str(h?.to) || !str(h?.when)) fail("each handoff needs to and when");

  // observability contract (agent-level overrides must stay within the platform base)
  const obsPath = join(dir, "observability", "contract.json");
  let slo = { ...camel(BASE_CONTRACT.slo_defaults) };
  if (existsSync(obsPath)) {
    const obs = readJson(obsPath, problems, "observability/contract.json");
    if (obs) {
      if (obs.schema !== "artispreneur.observability/v1") fail("observability/contract.json schema must be artispreneur.observability/v1");
      if (obs.agent !== slug) fail("observability/contract.json agent must equal folder name");
      if (obs.extends !== "platform-observability@1") fail('observability/contract.json must extend "platform-observability@1"');
      const o = (obs.slo ?? {}) as Record<string, number>;
      const d = BASE_CONTRACT.slo_defaults;
      if (o.run_p95_ms > d.run_p95_ms || o.verification_failure_rate_max > d.verification_failure_rate_max || o.error_rate_max > d.error_rate_max) {
        fail("observability slo may only tighten the platform defaults");
      }
      if (![o.run_p95_ms, o.verification_failure_rate_max, o.error_rate_max].every((n) => typeof n === "number" && n > 0)) fail("observability slo needs run_p95_ms, verification_failure_rate_max, error_rate_max");
      else slo = { runP95Ms: o.run_p95_ms, verificationFailureRateMax: o.verification_failure_rate_max, errorRateMax: o.error_rate_max };
      if (JSON.stringify(obs.extra_events ?? []) !== "[]") fail("extra_events are not supported in v1: add events to the platform contract instead");
    }
  } else fail("missing observability/contract.json");

  // state index must be exactly the runtime's namespaces
  const siPath = join(dir, "state-index", "index.json");
  if (existsSync(siPath)) {
    const si = readJson(siPath, problems, "state-index/index.json");
    if (si) {
      if (si.schema !== "artispreneur.state-index/v1") fail("state-index schema must be artispreneur.state-index/v1");
      if (si.agent !== slug) fail("state-index agent must equal folder name");
      if (si.store !== "durable-object-sqlite") fail('state-index store must be "durable-object-sqlite"');
      if (JSON.stringify(si.namespaces) !== JSON.stringify(STATE_NAMESPACES)) {
        fail("state-index namespaces drifted from src/core/state-schema.ts (regenerate with agents:migrate or copy the runtime definition)");
      }
    }
  } else fail("missing state-index/index.json");

  // knowledge base index
  const kbPath = join(dir, "knowledge-base", "index.json");
  if (existsSync(kbPath)) {
    const kb = readJson(kbPath, problems, "knowledge-base/index.json");
    if (kb) {
      if (kb.schema !== "artispreneur.knowledge-base/v1") fail("knowledge-base schema must be artispreneur.knowledge-base/v1");
      if (kb.retrieval !== "none") fail('knowledge-base retrieval must be "none" in v1 (no retrieval index is deployed)');
      const docs = Array.isArray(kb.documents) ? (kb.documents as { id: string; path: string; scope: string }[]) : null;
      if (!docs) fail("knowledge-base documents must be a list");
      else for (const d of docs) {
        const target = d.scope === "shared" ? join(REPO_ROOT, d.path) : join(dir, "knowledge-base", d.path);
        if (!existsSync(target)) fail(`knowledge-base document ${d.id} points at a missing file (${d.path})`);
      }
    }
  } else fail("missing knowledge-base/index.json");

  // workflows
  const wfDir = join(dir, "workflows");
  if (existsSync(join(wfDir, "run-skill.json"))) {
    const wf = readJson(join(wfDir, "run-skill.json"), problems, "workflows/run-skill.json");
    if (wf && wf.execution !== "single-pass") fail('workflows/run-skill.json must have execution "single-pass"');
  } else fail("missing workflows/run-skill.json (the one workflow the runtime executes)");
  for (const f of existsSync(wfDir) ? readdirSync(wfDir).filter((n) => n.endsWith(".json") && n !== "run-skill.json" && !n.endsWith(".schema.json")) : []) {
    const wf = readJson(join(wfDir, f), problems, `workflows/${f}`);
    if (wf && wf.execution !== "specified-not-executed") fail(`workflows/${f}: only run-skill.json may be executable; others must say "specified-not-executed"`);
  }

  // evals
  const evPath = join(dir, "evals", "evals.json");
  if (existsSync(evPath)) {
    const ev = readJson(evPath, problems, "evals/evals.json");
    if (ev) {
      if (ev.schema !== "artispreneur.evals/v1") fail("evals schema must be artispreneur.evals/v1");
      if (ev.agent !== slug) fail("evals agent must equal folder name");
      const th = (ev.thresholds ?? {}) as Record<string, number>;
      if (th.offline_pass_rate !== 1) fail("evals thresholds.offline_pass_rate must be 1 (offline cases are deterministic)");
      if (!(th.live_pass_rate > 0 && th.live_pass_rate <= 1)) fail("evals thresholds.live_pass_rate must be in (0,1]");
      if (!Array.isArray((ev.offline as { include?: string[] })?.include) || !(ev.offline as { include: string[] }).include.includes("platform-core")) fail('evals offline.include must contain "platform-core"');
      if (!Array.isArray(ev.live)) fail("evals live must be a list");
    }
  } else fail("missing evals/evals.json");

  const def: AgentDef = {
    id: slug, name: String(c.name ?? slug), role: String(c.role ?? ""), department: String(c.department ?? ""),
    population: POPULATIONS.includes(c.population as Population) ? (c.population as Population) : "vertical",
    reportsTo: typeof c.reports_to === "string" ? c.reports_to : null,
    mission: String(c.mission ?? ""), covenantBody,
    allowedTools: [], maxOutputChars: Number.isInteger(maxOut) ? (maxOut as number) : 12000,
    model: typeof runtime.model === "string" ? runtime.model : undefined,
    completionCriteria: strList(criteria) ? criteria : [], hardRules: strList(c.hard_rules) ? c.hard_rules : [],
    skills, subAgents, slo,
  };
  return { slug, dir, def, problems, raw: { covenant: c, handoffs, legacyId: String(c.legacy_id ?? ""), subAgentIds: subIds, skillIds } };
}

function camel(s: { run_p95_ms: number; verification_failure_rate_max: number; error_rate_max: number }) {
  return { runP95Ms: s.run_p95_ms, verificationFailureRateMax: s.verification_failure_rate_max, errorRateMax: s.error_rate_max };
}

function emptyLoaded(slug: string, dir: string, problems: string[]): LoadedAgent {
  return {
    slug, dir, problems,
    def: {
      id: slug, name: slug, role: "", department: "", population: "vertical", reportsTo: null, mission: "", covenantBody: "",
      allowedTools: [], maxOutputChars: 12000, completionCriteria: [], hardRules: [], skills: [], subAgents: [],
      slo: camel(BASE_CONTRACT.slo_defaults),
    },
    raw: { covenant: {}, handoffs: [], legacyId: "", subAgentIds: [], skillIds: [] },
  };
}
