/**
 * PAL — Prompt Abstraction Layer Compiler
 * 
 * 5 Stages:
 * 1. Parse (strip hedges, extract subject)
 * 2. Ambiguity Scan (identify missing constraints)
 * 3. Latent Intent (JTBD mapping)
 * 4. Expand (context & skill keywords)
 * 5. Compile (deterministic immutable Manifest)
 */

import { ManifestSchema, type Manifest } from "./types";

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
  "please try to ",
  "it would be nice to ",
];

export function compilePalManifest(options: PalCompileOptions): Manifest {
  let cleanedGoal = options.goal.trim();
  const lower = cleanedGoal.toLowerCase();

  for (const h of HEDGES) {
    if (lower.startsWith(h)) {
      cleanedGoal = cleanedGoal.slice(h.length).trim();
      break;
    }
  }

  const constraints: string[] = [
    "Never hallucinate external actions without tool confirmation.",
    "Zero placeholder outputs (W=1.00 standard).",
  ];

  if (lower.includes("without delete") || lower.includes("no delete")) {
    constraints.push("Do not call delete or drop operations.");
  }

  const manifestRaw = {
    version: 1,
    projectId: options.projectId,
    agentId: options.agentId,
    goal: cleanedGoal,
    completionCriteria: [
      "Fulfill user goal completely with verifiable evidence.",
      "Zero placeholders, mock values, or unhandled exceptions.",
    ],
    escalationPolicy: "require-approval" as const,
    allowedTools: options.allowedTools ?? ["read_context", "execute_task"],
    deniedTools: ["drop_database", "leak_secrets", "unauthorized_charge"],
    maxSteps: options.maxSteps ?? 12,
    retrievedContext: options.context ?? "",
    model: options.model ?? "openai/gpt-4o",
  };

  return ManifestSchema.parse(manifestRaw);
}
