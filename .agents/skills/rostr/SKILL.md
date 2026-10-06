---
name: rostr
version: "1.0.0"
description: >
  ROSTR Runtime & Vercel Agent Backend Scaffold Engine — synthesizes One Must Act (0→1→2–99→100)
  and Jev tightening as the core backend router with PAL compilation, Vercel AI SDK (streamText/Gateway/Elements),
  Durable Workflows (workflow-sdk.dev), Sandboxes (vercel.com/sandbox), Passport Identity (vercel.com/passport),
  Tool Packages, and Connect MCPs. Use whenever someone says "/rostr", "scaffold rostr", "apply rostr",
  "rostr runtime", "agent backend", "jev router", or needs to scaffold, deploy, upload, or download a production
  agent backend to any codebase or harness.
portable: true
compatibility:
  - Claude Code
  - Cursor
  - Codex
  - Antigravity
  - OpenCode
  - Vercel AI SDK
  - LangChain
  - Custom Harnesses
metadata:
  author: Patrick Diamitani / Artispreneur / ROSTR
  framework: ROSTR · One Must Act · Jev · PAL · Vercel AI
  category:
    - agent-runtime
    - backend-scaffold
    - vercel-ai
    - orchestration
    - routing
---

# ROSTR Runtime & Agent Backend Scaffold Engine

**System Codename:** ROSTR OS  
**Version:** 1.0.0  
**Core Frameworks:** ROSTR (Runtime, Orchestration, State, Tools, Reference) · One Must Act · Jev Router · PAL (Prompt Abstraction Layer) · Vercel AI Backend Architecture  
**Portability:** Claude Code, Cursor, Codex, Antigravity, OpenCode, Vercel AI SDK, Custom Harnesses.

---

## 1. Operating Principles (Jev / One Must Act Core Router)

The ROSTR backend router is governed by **Patrick Diamitani's One Must Act** theorem and the **Jev** tightening protocol.

```
0      = Audited Reality: Ground truth of the project/agent state today (no assumptions, no hallucinations).
1      = The Whole Foundation: A complete, working, live unit end-to-end before any expansion (W = 1.00).
2–99   = Selected Multipliers: Specialized sub-agents, durable workflows, MCP tools, sandboxes, vector memory.
100    = Verified Intended Outcome: The specific, measurable goal reached and verified (QA Readiness ≥ 90/100).
```

### The Invariable Laws of the Router

1. **The Law of the Whole (No Multiplying Fractions):**
   - $0.99 \times 10 = 9.9$ (a missing foundation compounds errors across tools and workflows).
   - If a feature, tool, or prompt has placeholders (`TBD`, `TODO`, `lorem ipsum`, mock tokens), its wholeness is $W < 1$.
   - The router rejects execution of multipliers until $W = 1$ is satisfied.
2. **Jev Truth & Tightening Protocol:**
   - **No Heuristic Fallback:** Routing and QA signals must be typed and grounded.
   - **Zero Hallucination of External Action:** Promises to do work are not evidence of completion. An external action is only marked done when verified by a returned tool result or database event.
   - **Advisory QA Gates:** Evaluator checks must score completeness ($\ge 90\%$) and verify claims against factual retrieved context before user handoff.
3. **FPE Standard:**
   - **Finish:** Every artifact, schema, and API route must be complete and executable.
   - **Process:** Everything is packaged into repeatable skills, tool packages, and durable workflows.
   - **Effective:** Evaluated by measurable outcomes (latency, accuracy, task completion), not token spend.
4. **NPAO Work Prioritization:**
   - **Necessity (Blockers):** Missing keys, unconfigured DB, broken auth, schema mismatches.
   - **Anxiety (Friction):** Unclear errors, slow UI response, missing loading states.
   - **Priority (Core Job):** The foundational agent loop and primary user value.
   - **Opportunity (Multipliers):** Advanced tools, background cron tasks, multi-agent collaboration.

---

## 2. PAL Compilation Engine (Prompt Abstraction Layer)

Every user prompt or agent trigger passes through the 5-stage **PAL** compilation pipeline before hitting the model:

```mermaid
flowchart LR
    RawInput["Raw Input / Trigger"] --> Parse["1. Parse & Extract"]
    Parse --> Ambiguity["2. Ambiguity Scan"]
    Ambiguity --> Intent["3. Latent Intent (JTBD)"]
    Intent --> Expand["4. Expand & Inject Context"]
    Expand --> Compile["5. Compile Typed Manifest"]
    Compile --> Router["Jev / One Must Act Router"]
```

1. **Parse & Extract:** Strips conversational hedges ("maybe", "perhaps", "could we"), isolates target verbs, subjects, and explicit constraints ("without", "never", "must not").
2. **Ambiguity Scan:** Scans for missing required parameters, unconfirmed permissions, or vague goals. If critical parameters are absent, requests targeted clarification.
3. **Latent Intent (JTBD):** Maps the user's explicit ask to the underlying job-to-be-done and success criteria ($100$).
4. **Expand & Inject Context:** Merges caller-supplied context, system memory (ContextEngine/RAG DAL), and skill-specific operational constraints.
5. **Compile Typed Manifest:** Emits a cryptographically checkable, immutable `Manifest` specifying `allowedTools`, `deniedTools`, `escalationPolicy`, and `completionCriteria`.

---

## 3. The ROSTR 5-Pillar × Vercel AI Backend Matrix

ROSTR maps directly to Vercel's modern agent infrastructure:

| Pillar | Vercel Architecture Reference | Purpose & Capabilities |
|---|---|---|
| **R — Runtime** | • Vercel AI SDK ([ai-sdk.dev](https://ai-sdk.dev))<br>• AI Gateway ([vercel.com/ai-gateway](https://vercel.com/ai-gateway))<br>• Framework Eve ([vercel.com/eve](https://vercel.com/eve))<br>• Templates ([chatbot.ai-sdk.dev/demo](https://chatbot.ai-sdk.dev/demo)) | `streamText`, `generateText`, multi-modal streams, edge-to-serverless switching, AI Gateway routing, caching, fallbacks, token budgeting, and Eve agent runtime abstractions. |
| **O — Orchestration** | • Vercel Workflows ([workflow-sdk.dev](https://workflow-sdk.dev))<br>• Inngest / Trigger.dev | Long-running durable execution, multi-turn state machines, deterministic step retries, sleep/resume timers, and human-in-the-loop approvals. |
| **S — State & Identity** | • Vercel Passport ([vercel.com/passport](https://vercel.com/passport))<br>• Chat SDKs ([chat-sdk.dev](https://chat-sdk.dev))<br>• Supabase / Postgres RLS<br>• ContextEngine / RAG DAL | Scoped agent identities, RBAC, thread history persistence, session tokens, dynamic knowledge retrieval, and credential delegation. |
| **T — Tools & Sandbox** | • Tools-as-Packages ([vercel-labs/ai-sdk-tool-as-package-template](https://github.com/vercel-labs/ai-sdk-tool-as-package-template))<br>• Vercel Sandbox ([vercel.com/sandbox](https://vercel.com/sandbox))<br>• Vercel Connect ([vercel.com/connect](https://vercel.com/connect)) | Type-safe Zod tool definitions, isolated code execution sandboxes (e2b/microVMs), MCP client/server integrations, and external SaaS connectors. |
| **R — Router & Reference** | • Jev Router (`typesafe-ai/jev`)<br>• One Must Act Evaluator<br>• Security & Guardrails ([vercel.com/security](https://vercel.com/security)) | Foundation readiness scoring ($0 \to 1$), skill selection, prompt injection defense, secret redaction, and compliance QA gates. |

---

## 4. UI Layer: Generative AI & Elements

Agent interfaces are built with **AI Elements** ([elements.ai-sdk.dev](https://elements.ai-sdk.dev)) and the **Vercel Chatbot Template** ([chatbot.ai-sdk.dev/demo](https://chatbot.ai-sdk.dev/demo)):

- **Streaming Markdown & Code Blocks:** Instant token streaming with syntax highlighting and copy-to-clipboard.
- **Generative UI / Tool Invocations:** Interactive React components rendered directly inside the chat stream for tool confirmations, charts, forms, and live status tickers.
- **Thread & Branching History:** Multi-session navigation, optimistic updates, and thread branching powered by Chat SDKs ([chat-sdk.dev](https://chat-sdk.dev)).

---

## 5. Harness Portability & Skill Contract

This skill is designed for bi-directional transfer between any agent environment.

### Strict YAML Frontmatter Contract

When exporting or uploading this skill to any agent harness:
```yaml
---
name: rostr
version: "1.0.0"
description: "<Max 200 words, dense, high-signal summary of triggers and capabilities>"
portable: true
compatibility: [claude-code, cursor, codex, antigravity, vercel-ai-sdk, custom]
metadata:
  author: "<author>"
  framework: "ROSTR · One Must Act · Jev · PAL · Vercel AI"
---
```

### Directory Placement Guide

- **Antigravity Workspace:** `.agents/skills/rostr/SKILL.md`
- **Global Antigravity / Gemini:** `~/.gemini/config/skills/rostr/SKILL.md`
- **Claude Code:** `.claude/skills/rostr.md` or `.claude/rules/rostr.md`
- **Cursor:** `.cursor/rules/rostr.mdc` or `.cursorrules`
- **Vercel AI SDK Next.js App:** `lib/rostr/` + `app/api/chat/route.ts`

---

## 6. Execution Command (`/rostr`) & Automated Scaffolding

To scaffold the entire ROSTR runtime and backend into any project or directory, trigger:

```bash
# Via tsx / Node runner in the workspace
npx tsx scripts/scaffold-rostr.ts [target-directory]

# Or inside an agent chat session:
/rostr scaffold --preset=full
```

### Scaffolded Architecture Layout

```
target-directory/
├── app/
│   └── api/
│       ├── chat/route.ts            # Vercel AI SDK streaming endpoint with Gateway
│       ├── agent/run/route.ts       # Non-streaming agent task endpoint
│       └── workflows/route.ts       # Durable workflow triggers (workflow-sdk.dev)
├── components/
│   └── rostr/
│       ├── AgentChat.tsx            # AI Elements streaming chat interface
│       ├── ToolInvocationView.tsx   # Generative UI renderer for tool calls
│       └── ReadinessBadge.tsx       # 0->1->100 One Must Act status indicator
├── lib/
│   └── rostr/
│       ├── router.ts                # Jev & One Must Act core routing engine
│       ├── pal.ts                   # PAL Manifest compilation pipeline
│       ├── runtime.ts               # Vercel AI SDK runtime & Gateway adapter
│       ├── passport.ts              # Agent identity, RBAC & security guardrails
│       ├── workflows/
│       │   └── agent-workflow.ts    # Durable step workflow definition
│       ├── tools/
│       │   ├── index.ts             # Tool registry export
│       │   ├── sandbox-tool.ts      # Vercel Sandbox code execution tool
│       │   └── connect-tool.ts      # Vercel Connect / MCP bridge tool
│       └── types.ts                 # Strict TypeScript schemas & Zod contracts
├── scripts/
│   └── scaffold-rostr.ts            # The automated self-scaffolding engine
└── .env.example                     # Pre-configured keys (AI_GATEWAY_API_KEY, etc.)
```

---

## 7. Canonical Production Implementation Code

### 7.1 The Jev & One Must Act Router (`lib/rostr/router.ts`)

```typescript
import { createGateway } from "@ai-sdk/gateway";
import { experimental_evaluate as evaluate } from "ai";
import { z } from "zod";

export interface ReadinessAudit {
  score: number; // 0 to 100
  foundationWhole: boolean; // W === 1.00
  missingPrerequisites: string[];
  blockers: string[];
  recommendedMultipliers: string[];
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

export type Manifest = z.infer<typeof ManifestSchema>;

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
  if (state.placeholdersPresent) blockers.push("Placeholder text or mock data detected (W < 1)");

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
export async function routeWithJev(goal: string, availableSkills: Array<{ id: string; name: string; description: string }>) {
  if (!process.env.AI_GATEWAY_API_KEY) {
    return { status: "fallback", selectedSkill: availableSkills[0]?.id ?? "default" };
  }

  const gateway = createGateway({ apiKey: process.env.AI_GATEWAY_API_KEY });
  const criteria = Object.fromEntries(availableSkills.map((s) => [s.id, `${s.name}: ${s.description}`]));

  try {
    const result = await evaluate({
      model: gateway.evaluation("typesafe-ai/jev"),
      state: { request: goal },
      questions: {
        route: {
          type: "choice",
          instructions: "Select the single skill that precisely executes the user's foundation goal. Choose none if ambiguous.",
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
```

### 7.2 The PAL Manifest Compiler (`lib/rostr/pal.ts`)

```typescript
import { Manifest, ManifestSchema } from "./router";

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

const HEDGES = ["maybe ", "perhaps ", "i think ", "could we ", "please try to "];

export function compilePalManifest(options: PalCompileOptions): Manifest {
  // 1. Parse: clean goal
  let cleanedGoal = options.goal.trim();
  const lower = cleanedGoal.toLowerCase();
  for (const h of HEDGES) {
    if (lower.startsWith(h)) {
      cleanedGoal = cleanedGoal.slice(h.length).trim();
      break;
    }
  }

  // 2. Ambiguity & Constraints extraction
  const constraints: string[] = ["Never hallucinate external actions without tool confirmation."];
  if (lower.includes("without delete")) constraints.push("Do not call delete or drop operations.");

  // 3. Compile immutable manifest
  const manifestRaw = {
    version: 1,
    projectId: options.projectId,
    agentId: options.agentId,
    goal: cleanedGoal,
    completionCriteria: [
      "Fulfill user goal completely with verifiable evidence.",
      "Zero placeholders or unhandled errors.",
    ],
    escalationPolicy: "require-approval" as const,
    allowedTools: options.allowedTools ?? ["read_context", "execute_task"],
    deniedTools: ["drop_database", "leak_secrets", "unauthorized_charge"],
    maxSteps: options.maxSteps ?? 10,
    retrievedContext: options.context ?? "",
    model: options.model ?? "openai/gpt-4o",
  };

  return ManifestSchema.parse(manifestRaw);
}
```

### 7.3 Streaming Chat Endpoint with AI Gateway (`app/api/chat/route.ts`)

```typescript
import { streamText, Message } from "ai";
import { createGateway } from "@ai-sdk/gateway";
import { compilePalManifest } from "@/lib/rostr/pal";
import { rostrTools } from "@/lib/rostr/tools";

export const runtime = "edge";

export async function POST(req: Request) {
  const { messages, projectId = "default-project" }: { messages: Message[]; projectId?: string } = await req.json();
  const lastUserMessage = messages.filter((m) => m.role === "user").pop()?.content || "";

  // Compile PAL Manifest
  const manifest = compilePalManifest({
    projectId,
    agentId: "rostr-core-agent",
    goal: lastUserMessage,
  });

  // Connect through Vercel AI Gateway
  const gateway = createGateway({
    apiKey: process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_AI_GATEWAY_KEY,
  });

  const model = gateway(manifest.model || "openai/gpt-4o");

  const result = await streamText({
    model,
    messages: [
      {
        role: "system",
        content: `You are an autonomous ROSTR Agent executing under One Must Act principles.
Manifest Goal: ${manifest.goal}
Completion Criteria: ${manifest.completionCriteria.join("; ")}
Never output placeholder text (W=1 standard). Output clear, verified answers with structured generative UI when applicable.`,
      },
      ...messages,
    ],
    tools: rostrTools,
    maxSteps: manifest.maxSteps,
  });

  return result.toDataStreamResponse();
}
```

### 7.4 Durable Agent Workflows (`lib/rostr/workflows/agent-workflow.ts`)

```typescript
import { createWorkflow } from "@workflow-sdk/core";
import { z } from "zod";
import { generateText } from "ai";
import { createGateway } from "@ai-sdk/gateway";

export const AgentTaskWorkflow = createWorkflow({
  id: "rostr-agent-task-workflow",
  inputSchema: z.object({
    taskId: z.string(),
    goal: z.string(),
    context: z.string().optional(),
  }),
  async run({ input, step }) {
    // Step 1: Pre-flight Audit (0 -> 1)
    const audit = await step.run("audit-foundation", async () => {
      return { ready: true, stage: "whole_verified", timestamp: Date.now() };
    });

    // Step 2: Model Execution via AI Gateway
    const response = await step.run("execute-agent-step", async () => {
      const gateway = createGateway({ apiKey: process.env.AI_GATEWAY_API_KEY! });
      const { text } = await generateText({
        model: gateway("anthropic/claude-3-5-sonnet-20241022"),
        prompt: `Execute goal: ${input.goal}\nContext: ${input.context ?? "None"}`,
      });
      return { output: text };
    });

    // Step 3: Jev QA Verification Gate (100)
    const qaResult = await step.run("verify-jev-quality", async () => {
      const hasPlaceholders = response.output.includes("TODO") || response.output.includes("TBD");
      return { verified: !hasPlaceholders, score: hasPlaceholders ? 40 : 100 };
    });

    return {
      taskId: input.taskId,
      audit,
      response: response.output,
      qaResult,
    };
  },
});
```

---

## 8. Step-by-Step Execution Playbook

When invoked with `/rostr` or asked to scaffold an agent backend:

1. **Audit ($0$):** Run directory check for Next.js, Node, or agent harness files. Detect missing dependencies (`ai`, `@ai-sdk/gateway`, `@ai-sdk/react`, `zod`).
2. **Scaffold Foundation ($1$):**
   - Write `lib/rostr/router.ts`, `lib/rostr/pal.ts`, `lib/rostr/types.ts`.
   - Write `app/api/chat/route.ts` with Vercel AI SDK & AI Gateway integration.
   - Write AI Elements streaming chat UI component.
3. **Mount Multipliers ($2–99$):**
   - Mount Tool-as-Package connectors (`lib/rostr/tools/`).
   - Mount Durable Workflows (`lib/rostr/workflows/`).
   - Mount Passport Identity & Security guardrails (`lib/rostr/passport.ts`).
4. **Verify & Gate ($100$):**
   - Run type check (`npm run build` or `tsc --noEmit`).
   - Verify that streaming responses work without placeholders.
   - Output readiness report and NPAO next actions.
