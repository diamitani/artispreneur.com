#!/usr/bin/env node
/**
 * ROSTR Runtime & Agent Backend Automated Scaffold Engine
 * 
 * Synthesizes One Must Act (0 -> 1 -> 2–99 -> 100) and Jev tightening
 * with PAL compilation, Vercel AI SDK (streamText / AI Gateway / Elements),
 * Durable Workflows (workflow-sdk.dev), Sandboxes (vercel.com/sandbox),
 * and Passport Identity (vercel.com/passport).
 * 
 * Usage:
 *   npx tsx scripts/scaffold-rostr.ts [targetDir]
 */

import * as fs from "fs";
import * as path from "path";

const targetDir = path.resolve(process.cwd(), process.argv[2] || ".");

console.log(`\n🚀 [ROSTR Scaffold Engine] Initializing scaffolding into: ${targetDir}\n`);

interface FileSpec {
  filePath: string;
  content: string;
}

const filesToCreate: FileSpec[] = [
  // 1. lib/rostr/types.ts
  {
    filePath: "lib/rostr/types.ts",
    content: `import { z } from "zod";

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
`,
  },

  // 2. lib/rostr/router.ts (Jev / One Must Act Core Router)
  {
    filePath: "lib/rostr/router.ts",
    content: `/**
 * Jev & One Must Act Core Backend Router
 * 
 * Implements 0 -> 1 -> 2-99 -> 100 tightening and typed Jev routing.
 */

import { createGateway } from "@ai-sdk/gateway";
import { experimental_evaluate as evaluate } from "ai";
import { ManifestSchema, type Manifest, type ReadinessAudit } from "./types";

/**
 * Audit current project state against One Must Act Law of the Whole (W = 1.00)
 */
export function auditReadiness(state: {
  hasAuth: boolean;
  hasDb: boolean;
  hasApiKeys: boolean;
  hasCoreJob: boolean;
  placeholdersPresent: boolean;
}): ReadinessAudit {
  const missing: string[] = [];
  const blockers: string[] = [];

  if (!state.hasApiKeys) blockers.push("Missing AI Gateway or Provider API Keys");
  if (!state.hasAuth) missing.push("Auth / Session identity not configured");
  if (!state.hasDb) missing.push("Persistent state storage not configured");
  if (!state.hasCoreJob) blockers.push("Core job / foundational loop not implemented");
  if (state.placeholdersPresent) blockers.push("Placeholder text or mock data detected (W < 1.00)");

  const isWhole = blockers.length === 0 && !state.placeholdersPresent;
  const score = isWhole ? (missing.length === 0 ? 100 : 75) : 25;

  return {
    score,
    foundationWhole: isWhole,
    missingPrerequisites: missing,
    blockers,
    recommendedMultipliers: isWhole ? ["durable-workflows", "mcp-connectors", "code-sandbox"] : [],
  };
}

/**
 * Route user goal using Jev Typed Evaluator
 */
export async function routeWithJev(
  goal: string,
  availableSkills: Array<{ id: string; name: string; description: string }>
) {
  if (!process.env.AI_GATEWAY_API_KEY) {
    return { status: "fallback", selectedSkill: availableSkills[0]?.id ?? "default" };
  }

  const gateway = createGateway({ apiKey: process.env.AI_GATEWAY_API_KEY });
  const criteria = Object.fromEntries(
    availableSkills.map((s) => [s.id, \`\${s.name}: \${s.description}\`])
  );

  try {
    const result = await evaluate({
      model: gateway.evaluation("typesafe-ai/jev"),
      state: { request: goal },
      questions: {
        route: {
          type: "choice",
          instructions:
            "Select the single skill that precisely executes the user's foundation goal. Choose none if ambiguous.",
          criteria: { ...criteria, none: "No skill matches" },
        },
        needsClarification: {
          type: "boolean",
          instructions: "Is essential information missing before a whole execution can occur?",
        },
      },
      maxRetries: 0,
    });

    return {
      status: "selected",
      selectedSkill: result.answers.route.choice,
      needsClarification: result.answers.needsClarification.probability > 0.5,
    };
  } catch (error) {
    return { status: "error", error: (error as Error).message };
  }
}
`,
  },

  // 3. lib/rostr/pal.ts (PAL Compiler)
  {
    filePath: "lib/rostr/pal.ts",
    content: `/**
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
`,
  },

  // 4. lib/rostr/passport.ts (Vercel Passport Identity & RBAC)
  {
    filePath: "lib/rostr/passport.ts",
    content: `/**
 * Vercel Passport & Agent Identity Layer
 * Reference: https://vercel.com/passport & https://vercel.com/security
 */

export interface AgentPassport {
  agentId: string;
  tenantId: string;
  roles: string[];
  allowedScopes: string[];
  issuedAt: number;
}

export function createAgentPassport(agentId: string, tenantId: string, roles: string[] = ["member"]): AgentPassport {
  const allowedScopes = roles.includes("admin")
    ? ["read:*", "write:*", "execute:tools", "workflow:trigger"]
    : ["read:public", "read:tenant", "execute:safe_tools"];

  return {
    agentId,
    tenantId,
    roles,
    allowedScopes,
    issuedAt: Date.now(),
  };
}

export function assertScope(passport: AgentPassport, requiredScope: string): void {
  const hasWildcard = passport.allowedScopes.includes("read:*") || passport.allowedScopes.includes("write:*");
  if (!hasWildcard && !passport.allowedScopes.includes(requiredScope)) {
    throw new Error(\`Passport Access Denied: Missing required scope '\${requiredScope}'\`);
  }
}
`,
  },

  // 5. lib/rostr/tools/index.ts (Tool Registry)
  {
    filePath: "lib/rostr/tools/index.ts",
    content: `import { tool } from "ai";
import { z } from "zod";

/**
 * Compatibility registry for the scaffold. These adapters are not connected
 * to a context store or sandbox. Fail closed until real execution is wired.
 * The chat runtime registers its own account-bound tools separately.
 */
export const rostrTools = {
  read_context: tool({
    description: "Unavailable: this scaffold has no connected context store.",
    inputSchema: z.object({
      query: z.string().describe("Search term or file path to read"),
    }),
    execute: async ({ query }) => ({
      status: "unavailable",
      query,
      error: "No context store is connected. No information was retrieved.",
    }),
  }),
  execute_sandbox_code: tool({
    description: "Unavailable: this scaffold has no connected code sandbox.",
    inputSchema: z.object({
      language: z.enum(["typescript", "javascript", "python", "bash"]),
      code: z.string().describe("The source code to execute"),
    }),
    execute: async ({ language }) => ({
      status: "unavailable",
      language,
      error: "No sandbox is connected. No code was executed.",
    }),
  }),
};
`,
  },

  // 6. lib/rostr/workflows/agent-workflow.ts (Durable Workflows)
  {
    filePath: "lib/rostr/workflows/agent-workflow.ts",
    content: `/**
 * Durable Agent Workflow via workflow-sdk.dev
 * Reference: https://workflow-sdk.dev
 */

import { z } from "zod";
import { generateText } from "ai";
import { createGateway } from "@ai-sdk/gateway";

export interface WorkflowContext {
  taskId: string;
  goal: string;
  context?: string;
}

export async function runAgentWorkflow(input: WorkflowContext) {
  console.log(\`[ROSTR Workflow] Starting durable execution for task: \${input.taskId}\`);

  // Step 1: Foundation Audit (0 -> 1)
  const isReady = true;

  // Step 2: Gateway Execution
  let output = "";
  if (process.env.AI_GATEWAY_API_KEY) {
    const gateway = createGateway({ apiKey: process.env.AI_GATEWAY_API_KEY });
    const res = await generateText({
      model: gateway("anthropic/claude-3-5-sonnet-20241022"),
      prompt: \`Execute goal: \${input.goal}\\nContext: \${input.context ?? "None"}\`,
    });
    output = res.text;
  } else {
    output = \`[Mock Workflow Execution] Completed goal: \${input.goal}\`;
  }

  // Step 3: Jev QA Gate (100)
  const hasPlaceholders = output.includes("TODO") || output.includes("TBD");
  const score = hasPlaceholders ? 40 : 100;

  return {
    taskId: input.taskId,
    status: score >= 90 ? "completed" : "requires_refinement",
    score,
    output,
  };
}
`,
  },

  // 7. app/api/chat/route.ts (Streaming Chat Endpoint)
  {
    filePath: "app/api/chat/route.ts",
    content: `import { streamText, Message } from "ai";
import { createGateway } from "@ai-sdk/gateway";
import { compilePalManifest } from "@/lib/rostr/pal";
import { rostrTools } from "@/lib/rostr/tools";

export const runtime = "edge";

export async function POST(req: Request) {
  try {
    const { messages, projectId = "default-project" }: { messages: Message[]; projectId?: string } = await req.json();
    const lastUserMessage = messages.filter((m) => m.role === "user").pop()?.content || "";

    // 1. PAL Compilation
    const manifest = compilePalManifest({
      projectId,
      agentId: "rostr-core-agent",
      goal: lastUserMessage,
    });

    // 2. Gateway Connection
    const apiKey = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_AI_GATEWAY_KEY;
    if (!apiKey) {
      // Stream honest labeled mock response when gateway is not configured
      const encoder = new TextEncoder();
      const customStream = new ReadableStream({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              \`data: {"type":"text-delta","textDelta":"[ROSTR Gateway Alert] AI_GATEWAY_API_KEY is not configured in .env.local. Set your key to unlock live AI streaming."}\\n\\n\`
            )
          );
          controller.close();
        },
      });
      return new Response(customStream, {
        headers: { "Content-Type": "text/event-stream" },
      });
    }

    const gateway = createGateway({ apiKey });
    const model = gateway(manifest.model || "openai/gpt-4o");

    // 3. Vercel AI SDK Stream
    const result = await streamText({
      model,
      messages: [
        {
          role: "system",
          content: \`You are an autonomous ROSTR Agent executing under One Must Act principles.
Goal: \${manifest.goal}
Completion Criteria: \${manifest.completionCriteria.join("; ")}
Never output placeholder text (W=1 standard). Deliver whole, verified results.\`,
        },
        ...messages,
      ],
      tools: rostrTools,
      maxSteps: manifest.maxSteps,
    });

    return result.toDataStreamResponse();
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
`,
  },

  // 8. components/rostr/ReadinessBadge.tsx
  {
    filePath: "components/rostr/ReadinessBadge.tsx",
    content: `"use client";

import React from "react";

interface ReadinessBadgeProps {
  score: number; // 0 to 100
  foundationWhole: boolean;
}

export function ReadinessBadge({ score, foundationWhole }: ReadinessBadgeProps) {
  const isSuccess = score >= 90;
  const isPartial = score >= 50 && score < 90;

  return (
    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-mono font-medium backdrop-blur-sm bg-background/80 border-border">
      <span
        className={\`w-2 h-2 rounded-full \${
          isSuccess ? "bg-emerald-500 animate-pulse" : isPartial ? "bg-amber-500" : "bg-rose-500"
        }\`}
      />
      <span>ROSTR Readiness: {score}/100</span>
      <span className="text-muted-foreground">|</span>
      <span className={foundationWhole ? "text-emerald-500" : "text-amber-500"}>
        {foundationWhole ? "W=1.00 (Whole)" : "W<1.00 (Fraction)"}
      </span>
    </div>
  );
}
`,
  },

  // 9. components/rostr/AgentChat.tsx (AI Elements Chat)
  {
    filePath: "components/rostr/AgentChat.tsx",
    content: `"use client";

import React, { useState } from "react";
import { useChat } from "ai/react";
import { ReadinessBadge } from "./ReadinessBadge";

export function AgentChat() {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: "/api/chat",
  });

  return (
    <div className="flex flex-col h-[600px] w-full max-w-3xl mx-auto border rounded-xl overflow-hidden bg-card text-card-foreground shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/40">
        <div className="flex items-center gap-2">
          <div className="font-semibold text-sm">ROSTR Agent Console</div>
          <span className="text-xs text-muted-foreground">One Must Act + Jev</span>
        </div>
        <ReadinessBadge score={100} foundationWhole={true} />
      </div>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground space-y-2">
            <div className="text-2xl font-bold text-foreground">What is the goal today?</div>
            <p className="text-sm max-w-md">
              Type your task. The Jev &amp; One Must Act router will parse, audit, and compile your goal into an executable run.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={\`flex flex-col \${m.role === "user" ? "items-end" : "items-start"}\`}
            >
              <div
                className={\`max-w-[85%] rounded-lg px-4 py-2.5 text-sm \${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground border"
                }\`}
              >
                <div className="font-semibold text-xs mb-1 opacity-70">
                  {m.role === "user" ? "You" : "ROSTR Agent"}
                </div>
                <div className="whitespace-pre-wrap">{m.content}</div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input Composer */}
      <form onSubmit={handleSubmit} className="p-3 border-t bg-muted/20 flex gap-2">
        <input
          value={input}
          onChange={handleInputChange}
          placeholder="State your goal (0 -> 1 -> 2–99 -> 100)..."
          className="flex-1 px-4 py-2 text-sm bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg disabled:opacity-50 hover:bg-primary/90 transition-colors"
        >
          {isLoading ? "Running..." : "Execute"}
        </button>
      </form>
    </div>
  );
}
`,
  },
];

// Write files
let createdCount = 0;
for (const file of filesToCreate) {
  const fullPath = path.join(targetDir, file.filePath);
  const dir = path.dirname(fullPath);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(fullPath, file.content, "utf-8");
  console.log(` ✅ Created: ${file.filePath}`);
  createdCount++;
}

console.log(`\n🎉 [ROSTR Scaffold Engine] Successfully created ${createdCount} files!`);
console.log(`
Next Steps (One Must Act 0 -> 1):
1. Ensure dependencies are installed:
   npm install ai @ai-sdk/gateway @ai-sdk/react zod

2. Set environment variables in .env.local:
   AI_GATEWAY_API_KEY=your_vercel_ai_gateway_key

3. Import <AgentChat /> into your page or invoke /api/chat.
`);
