// Manifest in five stages:
//   1. extract — pull the verb, the target, and any constraints from the goal
//   2. inject  — merge caller-supplied context into the manifest
//   3. enhance — strip hedging, add skill-specific guidance keywords
//   4. compile — build the Manifest object
//   5. route   — pick the model from the agent definition

import type { AgentDef, AgentManifest, Manifest } from "./types";
import { ManifestSchema } from "./types";

export interface CompileInput {
  projectId: string;
  agent: AgentDef;
  goal: string;
  skillName?: string;
  skillText?: string;
  context?: string;
  allowedTools?: string[];
  maxSteps?: number;
}

export interface PalCompileOptions {
  projectId: string;
  agentId: string;
  goal: string;
  context?: string;
  skillText?: string;
  allowedTools?: string[];
  maxSteps?: number;
  model?: string;
}

const HEDGES = [
  "maybe ",
  "perhaps ",
  "i think we should ",
  "could we ",
  "might be good to ",
  "it would be nice to ",
  "please try to ",
];

const CONSTRAINT_MARKERS = [
  "without ",
  "only if ",
  "as long as ",
  "must not ",
  "never ",
  "but first ",
];

const SKILL_KEYWORDS: Record<string, string[]> = {
  research: ["cite sources", "verify claims against the sources", "note what is unknown"],
  write: ["clear structure", "plain language", "complete draft, no placeholders"],
  code: ["working code", "handle errors", "brief comments only"],
  design: ["clear hierarchy", "consistent layout", "readable at a glance"],
  analyze: ["state assumptions", "show the numbers", "note limitations"],
  default: ["be specific", "be complete", "note assumptions explicitly"],
};

// -- Stage 1: extract ---------------------------------------------------------

function stripHedges(text: string): string {
  let out = text.trim();
  const low = out.toLowerCase();
  for (const h of HEDGES) {
    if (low.startsWith(h)) {
      out = out.slice(h.length);
      break;
    }
  }
  out = out.trim();
  if (out) {
    out = out[0].toUpperCase() + out.slice(1);
  }
  if (out && !/[.!?:]$/.test(out)) {
    out += ".";
  }
  return out;
}

function extractConstraints(goal: string): string[] {
  const found: string[] = [];
  const low = goal.toLowerCase();
  for (const marker of CONSTRAINT_MARKERS) {
    const idx = low.indexOf(marker);
    if (idx >= 0) {
      const tail = goal.slice(idx).split(/[.;]/)[0].trim();
      if (tail) {
        found.push(tail);
      }
    }
  }
  return found;
}

// -- Stage 3: enhance ----------------------------------------------------------

function guidanceFor(skillName: string | undefined, goal: string): string[] {
  const hay = `${skillName ?? ""} ${goal}`.toLowerCase();
  for (const key of Object.keys(SKILL_KEYWORDS)) {
    if (key !== "default" && hay.includes(key)) {
      return SKILL_KEYWORDS[key];
    }
  }
  return SKILL_KEYWORDS["default"];
}

// -- Full pipeline --------------------------------------------------------------

/** Step ceiling for every PAL manifest; matches validateAgentManifest. */
export const MAX_MANIFEST_STEPS = 12;
function clampSteps(requested: number | undefined): number {
  if (requested === undefined || !Number.isFinite(requested)) return MAX_MANIFEST_STEPS;
  return Math.min(MAX_MANIFEST_STEPS, Math.max(1, Math.trunc(requested)));
}

export function compileManifest(input: CompileInput): Manifest {
  // Stage 1 — extract: verb + target + constraints from the raw goal text.
  const cleaned = stripHedges(input.goal);
  const constraints = extractConstraints(input.goal);

  // Stage 2 — inject: merge the caller-supplied context.
  const retrievedContext = input.context ?? "";

  // Stage 3 — enhance: skill-specific guidance keywords.
  const guidance = guidanceFor(input.skillName, input.goal);

  // Stage 4 — compile the manifest.
  const manifest: Manifest = {
    version: 1,
    completionCriteria: ["Produce a checkable result for the stated goal and label unknown facts.", HUMAN_REVIEW_CRITERION],
    escalationPolicy: "require-approval",
    deniedTools: ["write_file", "email_send", "publish", "charge"],
    memoryScope: "project",
    projectId: input.projectId,
    agentId: input.agent.id,
    skillName: input.skillName,
    goal: cleaned,
    skillText: input.skillText ?? "",
    retrievedContext,
    constraints: [...constraints, ...guidance.map((g) => `guidance: ${g}`)],
    // Caller may narrow read-only tools but cannot add new authority.
    allowedTools: (input.allowedTools ?? ["read_file", "list_dir"]).filter(
      (name) => name === "read_file" || name === "list_dir"
    ),
    // Hard ceiling (AGENTS.md): a caller or model can lower the step budget, never raise it.
    maxSteps: clampSteps(input.maxSteps),
    model: input.agent.model, // Stage 5 — route: model comes from the agent def.
  };

  return manifest;
}

export function compilePalManifest(options: PalCompileOptions): Manifest {
  const agentDef: AgentDef = {
    id: options.agentId,
    name: options.agentId,
    systemPrompt: "",
    skills: [],
    model: options.model,
  };
  return compileManifest({
    projectId: options.projectId,
    agent: agentDef,
    goal: options.goal,
    skillText: options.skillText,
    context: options.context,
    allowedTools: options.allowedTools,
    maxSteps: options.maxSteps,
  });
}

/** Hard gate: a model-produced or malformed manifest cannot authorize tools. */
export function validateManifest(manifest: Manifest): void {
  if (
    manifest.version !== 1 ||
    !manifest.projectId?.trim() ||
    !manifest.agentId?.trim() ||
    !manifest.goal?.trim() ||
    !Array.isArray(manifest.completionCriteria) ||
    !manifest.completionCriteria.length ||
    !["require-approval", "human-in-loop", "autonomous"].includes(manifest.escalationPolicy) ||
    !Array.isArray(manifest.allowedTools) ||
    !Array.isArray(manifest.deniedTools) ||
    !Number.isInteger(manifest.maxSteps) ||
    manifest.maxSteps < 1 ||
    manifest.maxSteps > MAX_MANIFEST_STEPS
  ) {
    throw new Error("invalid PAL manifest");
  }
  // Drafts are drafts until the artist approves them: no manifest may drop
  // the human-review criterion, so no receipt can read "complete" without it.
  if (!manifest.completionCriteria.includes(HUMAN_REVIEW_CRITERION)) {
    throw new Error("PAL manifest missing human review criterion");
  }
  const names = [...manifest.allowedTools, ...manifest.deniedTools];
  if (names.some((name) => typeof name !== "string" || !/^[a-zA-Z0-9_:.-]{1,100}$/.test(name))) {
    throw new Error("invalid PAL tool name");
  }
  if (manifest.allowedTools.some((name) => manifest.deniedTools.includes(name))) {
    throw new Error("PAL tool allow/deny conflict");
  }
}

/** Criterion every no-tool draft agent must carry: a draft is never the
 * promised artifact until the artist reviews it, so receipts stay incomplete. */
export const HUMAN_REVIEW_CRITERION = "Artist reviews and approves the draft before using it";
const READ_ONLY_TOOLS = new Set(["read_file", "list_dir"]);

/** Hard gate for agents/<slug>/manifest.json. If it doesn't validate, it doesn't run.
 * Returns the typed manifest or throws with every problem found. */
export function validateAgentManifest(raw: unknown, knownSkills: ReadonlySet<string>): AgentManifest {
  const problems: string[] = [];
  const m = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const allowed = ["projectId", "skillName", "allowedTools", "maxSteps", "completionCriteria", "needsApproval"];
  for (const key of Object.keys(m)) if (!allowed.includes(key)) problems.push(`unknown key ${key}`);
  if (m.projectId !== "artispreneur") problems.push("projectId must be artispreneur");
  if (typeof m.skillName !== "string" || !knownSkills.has(m.skillName)) problems.push("skillName is not in skill-registry.json");
  const strings = (v: unknown) => Array.isArray(v) && v.every((s) => typeof s === "string" && s.trim().length > 0);
  if (!strings(m.allowedTools)) problems.push("allowedTools must be a string array");
  else if ((m.allowedTools as string[]).some((t) => !READ_ONLY_TOOLS.has(t))) problems.push("allowedTools may only narrow to read-only tools until tool files ship");
  if (!Number.isInteger(m.maxSteps) || (m.maxSteps as number) < 1 || (m.maxSteps as number) > 12) problems.push("maxSteps must be an integer 1-12");
  if (!strings(m.completionCriteria) || !(m.completionCriteria as string[]).length) problems.push("completionCriteria must be a non-empty string array");
  else {
    const criteria = m.completionCriteria as string[];
    if (new Set(criteria).size !== criteria.length) problems.push("completionCriteria must be unique");
    if (!criteria.includes(HUMAN_REVIEW_CRITERION)) problems.push(`completionCriteria must include "${HUMAN_REVIEW_CRITERION}"`);
  }
  if (!strings(m.needsApproval) && !(Array.isArray(m.needsApproval) && m.needsApproval.length === 0)) problems.push("needsApproval must be a string array");
  else if ((m.needsApproval as string[]).some((t) => !(m.allowedTools as string[] | undefined)?.includes(t))) problems.push("needsApproval may only list allowed tools");
  if (problems.length) throw new Error(`invalid agent manifest: ${problems.join("; ")}`);
  return m as unknown as AgentManifest;
}
