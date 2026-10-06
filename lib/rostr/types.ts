import { z } from "zod";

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

export type Manifest = z.infer<typeof ManifestSchema>;

export interface ReadinessAudit {
  score: number; // 0 to 100
  foundationWhole: boolean; // W === 1.00
  missingPrerequisites: string[];
  blockers: string[];
  recommendedMultipliers: string[];
}
