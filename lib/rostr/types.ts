import { z } from "zod";

export type NpaoClass = "necessity" | "priority" | "anxiety" | "opportunity";

export interface SkillMeta {
  name: string;
  description: string;
  price_usd: number;
  vertical: string;
  version: string;
}

export const ManifestSchema = z.object({
  version: z.literal(1),
  projectId: z.string().min(1),
  agentId: z.string().min(1),
  goal: z.string().min(1),
  completionCriteria: z.array(z.string()).min(1),
  escalationPolicy: z.enum(["require-approval", "human-in-loop", "autonomous"]),
  allowedTools: z.array(z.string()),
  deniedTools: z.array(z.string()),
  maxSteps: z.number().int().min(1).max(100),
  retrievedContext: z.string().default(""),
  model: z.string().default("openai/gpt-4o"),
});

export interface ReadinessAudit {
  score: number; // 0 to 100
  foundationWhole: boolean; // W === 1.00
  missingPrerequisites: string[];
  blockers: string[];
  recommendedMultipliers: string[];
}

export interface AgentDef {
  id: string;
  name: string;
  systemPrompt: string;
  skills: string[];
  model?: string;
  /**
   * When true and systemPrompt is non-empty, the platform renders the
   * finished run as a user-facing reply in the agent's voice and emits it
   * as a `reply` SSE event. Opt-in: existing agents without this flag are
   * unaffected. The worker tool loop always keeps its machine contract.
   */
  voice_reply?: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  skills: string[];
  note?: string;
}

export interface Project {
  id: string;
  name: string;
  agents: AgentDef[];
  workspaces: Workspace[];
  skills: Record<string, SkillMeta>;
}

export interface Manifest {
  /** The compiler contract; incompatible versions fail closed. */
  version: 1;
  completionCriteria: string[];
  escalationPolicy: "require-approval" | "human-in-loop" | "autonomous";
  deniedTools: string[];
  memoryScope?: "session" | "project";
  projectId: string;
  agentId: string;
  skillName?: string;
  goal: string;
  skillText?: string;
  retrievedContext: string;
  constraints?: string[];
  allowedTools: string[];
  maxSteps: number;
  model?: string;
}

export interface RunStep {
  id: string;
  n: number;
  kind: "thought" | "action" | "result";
  text: string;
  at: string;
}

export interface TaskRecord {
  id: string;
  title: string;
  npao: NpaoClass;
  status: "pending" | "running" | "done" | "failed";
  manifest?: Manifest;
  error?: string;
  /** Truncated worker result on success — feeds the voice reply. */
  output?: string;
}

export interface Decision {
  at: string;
  text: string;
}

export interface RunRecord {
  id: string;
  projectId: string;
  agentId: string;
  goal: string;
  skillName?: string;
  status: "queued" | "running" | "done" | "failed";
  tasks: TaskRecord[];
  steps: RunStep[];
  decisions: Decision[];
  createdAt: string;
  /** Execution receipt. `complete=false` when skill claims remain unverified. */
  receipt?: import("./verification").VerificationReceipt;
}

export interface Entitlement {
  userId: string;
  projectId: string;
  skill: string;
  grantedVia: "purchase" | "subscription" | "mock";
  usesRemaining: number | null;
}

export type SseEvent = {
  type: "thought" | "action" | "result" | "done" | "error" | "reply";
  runId?: string;
  text?: string;
  data?: unknown;
};

/** agents/<slug>/manifest.json — the per-agent contract (Rostr v2 one structure). */
export interface AgentManifest {
  projectId: "artispreneur";
  skillName: string;
  allowedTools: string[];
  maxSteps: number;
  completionCriteria: string[];
  needsApproval: string[];
}

/** One agent folder compiled by scripts/build-agents.ts. */
export interface RostrAgentDef {
  slug: string;
  /** agents/<slug>/instructions.md — identity, voice, boundaries. */
  instructions: string;
  /** agents/<slug>/skills/<skillName>.md — the playbook for skillName. */
  playbook: string;
  manifest: AgentManifest;
}
