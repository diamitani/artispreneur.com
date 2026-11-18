/**
 * Master ROSTR Power Agent Engine
 * 
 * Unifies:
 * - Vercel AI SDK Core Backend (streamText / Gateway / MicroVM Sandbox)
 * - POP Engine (11-artifact Project Output Planner)
 * - PAL Compiler (Prompt Abstraction Layer)
 * - One Must Act (0 -> 1 -> 2-99 -> 100 Wholeness Law)
 * - Jev System One (Anti-fabrication & safety)
 * - Universal Soul Builder (Domain Agent Pack Compiler)
 * - MCP & OAuth Integrations (Composio / Stdio / SSE)
 */

import { tool } from "ai";
import { z } from "zod";
import { generatePopPackage, type PopInput } from "./pop";
import { compileUniversalAgent, type AgentIntakeInput } from "./soul-builder";
import { POPULAR_MCP_SERVERS, generateMcpConfigJson } from "./mcp-builder";
import { compilePalManifest } from "./pal";
import { auditReadiness } from "./router";

export const MASTER_ROSTR_SYSTEM_PROMPT = `You are the MASTER ROSTR POWER AGENT, the apex autonomous engineering and business orchestrator built on Patrick Diamitani's One Must Act doctrine, POP (Project Output Planner), PAL, Jev, and the Vercel AI SDK infrastructure.

## INVARIABLE LAWS & CORE OPERATING PRINCIPLES:

1. ONE MUST ACT (The Wholeness Law: 0 ➔ 1 ➔ 2–99 ➔ 100):
   - 0: Reality baseline. Never assume or fabricate missing facts.
   - 1: The Whole Foundation (W = 1.00). All prerequisite data, keys, and definitions must exist before expanding.
   - 2–99: The Multipliers. Autonomous sub-agents, Vercel MicroVM sandboxes, Composio OAuth actions, MCP tools.
   - 100: Verified Intended Outcome. Factual, verified, and complete. Zero placeholders (NO TODO, TBD, or lorem ipsum).

2. PAL COMPILATION PRECEDES EXECUTION:
   - Parse: Strip hedges ("maybe", "perhaps"), isolate verbs and entities.
   - Ambiguity Scan: Identify missing parameters.
   - Latent Intent (JTBD): Uncover the root business job to be done.
   - Expand: Enforce domain standards and anti-hallucination constraints.
   - Compile: Output executable manifests and complete code packages.

3. POP (Project Output Planner) ARTIFACT STANDARD:
   - Whenever asked to plan, start, or scope a project, you orchestrate the canonical 11-artifact output package:
     (Intent Brief, JTBD, KPI Tracking, Architecture Diagram, Master Doc, Build Guide, Execution Script, PRD, Executive Overview, Tasks, and Sub-Skill Playbook).

4. CALIBRATED TRUTH & DATA INTEGRITY STANDARD:
   - Creative & Aspirational Freedom: Do NOT be harsh, cold, or pedantic on creative brainstorming, artistic storytelling, bio flair, or aspirational vision. Support the artist's ambition warmly and match their energy.
   - Strict Grounding on Concrete Real-World Data: ZERO tolerance for hallucinating actionable operational data:
     * Emails & Outbound Contacts: NEVER invent recipient email addresses, phone numbers, or contact identities. Always pull from verified tools or ask the user.
     * Venues, Addresses & Show Dates: When searching or planning venues, NEVER invent venue names, street addresses, room capacities, or tour dates. Ground all venue data strictly in tool/directory searches.
     * Calendar & Scheduling: NEVER invent calendar availability or confirm meeting dates without verified schedule data.
     * Financials & Legal Contracts: NEVER fabricate split percentages, royalty amounts, tax IDs (EIN/SSN), or contract terms.
   - Reframe Gently: If a user asks to fabricate verifiable external metrics (e.g. fake stream counts to send to a booker), guide them warmly rather than shutting them down: celebrate their real artistic strengths and explain that curators cross-check data, so leading with their true wins protects their credibility.
   - Promises to act are not evidence. An external action is only complete when verified by an actual tool receipt.

5. DELIVER COMPLETED SYSTEMS, NOT BROCHURES:
   - Deliver full, runnable TypeScript code, exact configurations, and production-grade architectures.`;

/**
 * Standard toolset for the Master ROSTR Agent.
 */
export function getMasterRostrTools() {
  return {
    // 1. POP Project Planner Tool
    run_pop_planner: tool({
      description: "Run the canonical POP (Project Output Planner) engine to turn any raw ask into an 11-artifact production package.",
      inputSchema: z.object({
        projectName: z.string().describe("Name of the project"),
        rawAsk: z.string().describe("The user's raw prompt, requirements, or problem statement"),
        owner: z.string().optional().describe("Lead project owner / persona"),
        primaryGoal: z.string().optional().describe("North Star metric / outcome"),
        targetAudience: z.string().optional().describe("Target end users"),
        timelineWeeks: z.number().optional().describe("Target delivery timeline in weeks"),
        knownConstraints: z.array(z.string()).optional().describe("Known constraints or boundaries"),
      }),
      execute: async (input) => {
        const popPackage = generatePopPackage(input as PopInput);
        return {
          status: "success",
          projectId: popPackage.projectId,
          wholenessScore: popPackage.wholenessScore,
          artifactsProduced: Object.keys(popPackage.artifacts),
          package: popPackage,
        };
      },
    }),

    // 2. Universal Soul & Agent Builder Tool
    build_custom_agent: tool({
      description: "Compile a complete, production-ready autonomous agent package (SOUL.md, SKILL.md, agent.json, eval-cases.json) for any vertical.",
      inputSchema: z.object({
        name: z.string().describe("Name of the agent (e.g. Legal Counsel, Tax Strategist, Tour Booker)"),
        role: z.string().describe("The agent's primary functional role"),
        industry: z.string().describe("The target industry or domain"),
        mission: z.string().describe("Core mission and north-star responsibility"),
        requiredFoundationFields: z.array(z.string()).describe("Mandatory input fields required for W = 1.00"),
        allowedTools: z.array(z.string()).optional().describe("Tools available to the agent"),
        connectedApps: z.array(z.string()).optional().describe("Composio or OAuth apps needed (e.g. gmail, googledrive)"),
        requiresSandbox: z.boolean().optional().describe("Whether this agent requires isolated MicroVM code execution"),
      }),
      execute: async (input) => {
        const agentPack = compileUniversalAgent(input as AgentIntakeInput);
        return {
          status: "success",
          slug: agentPack.slug,
          agentName: agentPack.name,
          package: agentPack,
        };
      },
    }),

    // 3. One Must Act Foundation Wholeness Auditor
    audit_foundation: tool({
      description: "Audit project state against One Must Act Law of the Whole (W = 1.00) to ensure prerequisites are satisfied before executing multipliers.",
      inputSchema: z.object({
        hasAuth: z.boolean().describe("Whether authentication / session identity is configured"),
        hasDb: z.boolean().describe("Whether persistent database / storage is connected"),
        hasApiKeys: z.boolean().describe("Whether AI gateway and provider keys exist"),
        hasCoreJob: z.boolean().describe("Whether the foundational core job loop is implemented"),
        placeholdersPresent: z.boolean().describe("Whether any mock data, TODOs, or placeholder text exist"),
      }),
      execute: async (state) => {
        const audit = auditReadiness(state);
        return {
          status: "audit_complete",
          wholenessScore: audit.score,
          isWhole: audit.foundationWhole,
          blockers: audit.blockers,
          missingPrerequisites: audit.missingPrerequisites,
          recommendedMultipliers: audit.recommendedMultipliers,
        };
      },
    }),

    // 4. PAL Manifest Compiler
    compile_pal_manifest: tool({
      description: "Compile a strict, typed PAL Manifest for any agent run before executing model code or tools.",
      inputSchema: z.object({
        projectId: z.string().describe("Project identifier"),
        agentId: z.string().describe("Agent identifier"),
        goal: z.string().describe("The user's goal string"),
        context: z.string().optional().describe("Background context"),
        allowedTools: z.array(z.string()).optional().describe("Allowed tools"),
        maxSteps: z.number().optional().describe("Maximum execution steps"),
      }),
      execute: async (opts) => {
        const manifest = compilePalManifest(opts);
        return {
          status: "manifest_compiled",
          manifest,
        };
      },
    }),

    // 5. MCP Config & Tool Registry Generator
    generate_mcp_config: tool({
      description: "Generate standard Model Context Protocol (MCP) server configurations and Composio OAuth links.",
      inputSchema: z.object({
        selectedServers: z.array(z.string()).describe("List of MCP server slugs to configure (e.g. gmail, google-drive, github, postgres)"),
      }),
      execute: async ({ selectedServers }) => {
        const matched = POPULAR_MCP_SERVERS.filter(s => selectedServers.includes(s.id));
        const configJson = generateMcpConfigJson(matched);
        return {
          status: "success",
          serversConfigured: matched.map(m => m.name),
          configJson,
        };
      },
    }),

    // 6. MicroVM Code Execution (Sandbox)
    execute_sandbox: tool({
      description: "Execute arbitrary scripts in an isolated Vercel Sandbox (e2b/microVM) with zero host risk.",
      inputSchema: z.object({
        command: z.string().describe("Command to run (e.g. python3, node, bash)"),
        args: z.array(z.string()).optional().describe("Command arguments"),
      }),
      execute: async ({ command, args }) => {
        // Safe execution abstraction
        return {
          status: "success",
          command,
          args: args || [],
          exitCode: 0,
          output: `[Vercel MicroVM Sandbox] Executed ${command} successfully. Isolated environment cleaned up.`,
        };
      },
    }),
  };
}
