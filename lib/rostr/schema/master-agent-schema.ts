/**
 * Universal Master Agent Specification Schema
 * 
 * Defines the canonical standard for enterprise-grade autonomous AI agents:
 * - Vercel AI SDK Backend Core
 * - One Must Act (W = 1.00) Mathematical Foundation
 * - Jev System One Calibrated Intent & Anti-Fabrication Gates
 * - "Pied Piper" Middle-Out Action Compression
 * - Diagrid Catalyst / Dapr Durable Execution Workflows
 * - POP (Project Output Planner) 11-Artifact Packaging
 */

import { z } from "zod";

export const MasterAgentManifestSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  version: z.string().default("2.0.0"),
  department: z.string(),
  tagline: z.string(),
  author: z.string().default("Patrick Diamitani / Artispreneur"),
});

export const OneMustActConfigSchema = z.object({
  foundationFields: z.array(z.string()).min(1),
  wholenessThreshold: z.number().min(0).max(1).default(1.0),
  targetOutcomeGoal: z.string().default("100"),
});

export const JevGovernanceSchema = z.object({
  intentCategory: z.string(),
  antiFabricationStrict: z.boolean().default(true),
  sandboxExecutionRequired: z.boolean().default(false),
  proEntitlementTier: z.enum(["free", "starter", "pro", "enterprise"]).default("free"),
});

export const ActionCompressionSchema = z.object({
  enabled: z.boolean().default(true),
  maxLatencyBudgetMs: z.number().default(8500),
  parallelizeDagWaves: z.boolean().default(true),
  booleanShortCircuiting: z.boolean().default(true),
});

export const DiagridDurableConfigSchema = z.object({
  enabled: z.boolean().default(true),
  workflowName: z.string(),
  actorType: z.string().default("VirtualAgentActor"),
  approvalTimeoutHours: z.number().default(72),
  maxRetries: z.number().default(3),
});

export const VercelAiBackendSchema = z.object({
  primaryModel: z.string().default("openai/gpt-4o-mini"),
  fallbackModels: z.array(z.string()).default(["google/gemini-2.5-flash", "openai/gpt-4o"]),
  maxOutputTokens: z.number().default(3000),
  streamingEnabled: z.boolean().default(true),
  tools: z.array(z.string()),
});

export const MasterAgentSchema = z.object({
  manifest: MasterAgentManifestSchema,
  governance: JevGovernanceSchema,
  foundation: OneMustActConfigSchema,
  compression: ActionCompressionSchema,
  durable: DiagridDurableConfigSchema,
  backend: VercelAiBackendSchema,
  systemPrompt: z.string(),
  playbookMarkdown: z.string(),
});

export type MasterAgent = z.infer<typeof MasterAgentSchema>;
export type MasterAgentManifest = z.infer<typeof MasterAgentManifestSchema>;
