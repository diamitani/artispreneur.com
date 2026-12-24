/**
 * Shared types for the Artispreneur agents Worker.
 * Pure TypeScript: nothing in src/core imports Cloudflare APIs, so the whole
 * run engine can be tested in plain Node (see test/).
 */

import type { EvidenceKind } from "../../../lib/rostr/verification";

/** Which legacy family an agent was migrated from. */
export type Population = "vertical" | "rostr" | "label-team";

export interface SubAgentBrief {
  id: string;
  /** local = role brief owned by this agent; reference = another agent that reports to it. */
  kind: "local" | "reference";
  mission: string;
  inputs: string;
  outputs: string;
  constraints: string;
  /** Skill ids this brief applies to. Empty = every skill. */
  usedBySkills: string[];
  /** A specialist role: its prose is sent with every skill it owns. */
  specialist?: { name: string; body: string };
  /** For kind=reference, the slug of the referenced agent. */
  ref?: string;
}

export interface SkillDef {
  id: string;
  name: string;
  /**
   * playbook    = real step-by-step instructions, runnable.
   * needs-tools = a real playbook whose job depends on a tool or data source that is not built
   *                (directory lookups, uploads, storage writes). Refused: with no tool the model
   *                would invent the results.
   * template    = generic boilerplate; refused.
   */
  maturity: "playbook" | "needs-tools" | "template";
  /** Why a non-playbook skill is blocked. */
  blockedBy: string;
  deliverable: string;
  /** Playbook text. Empty for template skills (never sent to a model). */
  body: string;
}

export interface AgentDef {
  id: string;
  name: string;
  role: string;
  department: string;
  population: Population;
  reportsTo: string | null;
  mission: string;
  /** Covenant prose (identity + rules), sent as the system prompt. */
  covenantBody: string;
  /** Always an empty list until tool files ship (AGENTS.md hard rule). */
  allowedTools: string[];
  maxOutputChars: number;
  model?: string;
  completionCriteria: string[];
  hardRules: string[];
  skills: SkillDef[];
  subAgents: SubAgentBrief[];
  /** Per-agent observability overrides merged over the platform base. */
  slo: { runP95Ms: number; verificationFailureRateMax: number; errorRateMax: number };
}

/** Body of POST /v1/agents/:slug/runs */
export interface RunRequest {
  skill: string;
  goal?: string;
  /** Free text exactly as the artist supplied it. The only source of facts. */
  facts: string;
  /** "house" runs on the house model endpoint (HOUSE_MODEL_*); anything else uses the main provider. */
  pool?: "house";
}

export type RunStatus = "draft_pending_review" | "verification_failed" | "approved" | "failed";

export interface CheckRecord {
  criterion: string;
  state: "passed" | "failed" | "not_run";
  kind: EvidenceKind;
  evidenceId?: string;
  rejectionReason?: string;
}

export interface RunRecord {
  runId: string;
  agent: string;
  skill: string;
  artistHash: string;
  status: RunStatus;
  goal: string;
  /** Artist-supplied facts: PII-class, retained per state-index policy. */
  facts: string;
  draft: string;
  checks: CheckRecord[];
  errorCode: string | null;
  traceId: string;
  model: string;
  createdAt: number;
  updatedAt: number;
}

/** What the engine needs from storage. Implemented over DO SQLite and in memory. */
export interface RunStore {
  /** One-time ticket nonce. Returns false when it was already used. */
  claimNonce(nonce: string, now: number): boolean;
  insertRun(run: RunRecord): void;
  getRun(runId: string): RunRecord | null;
  updateRun(run: RunRecord): void;
  insertApproval(runId: string, approvedAt: number): void;
}

export interface ModelRequest {
  model: string;
  system: string;
  user: string;
  metadata: Record<string, string | number | boolean>;
}
export interface ModelResult {
  text: string;
  promptTokens?: number;
  completionTokens?: number;
}
export type ModelClient = (req: ModelRequest) => Promise<ModelResult>;

export interface EngineEnv {
  defaultModel: string;
  /** When true every run uses defaultModel (own endpoints serve only that model). */
  pinModel?: boolean;
}

export interface EngineDeps {
  agent: AgentDef;
  store: RunStore;
  model: ModelClient;
  emit: (event: string, fields: Record<string, unknown>) => void;
  env: EngineEnv;
  now: () => number;
  uuid: () => string;
}

export type EngineResult =
  | { ok: true; status: 201 | 200; body: Record<string, unknown> }
  | { ok: false; status: number; error: string; message: string; runId?: string };
