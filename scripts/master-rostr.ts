#!/usr/bin/env node
/**
 * MASTER ROSTR POWER AGENT CLI
 * 
 * The unified open-source CLI for:
 * 1. POP (Project Output Planner) — Generates the 11-artifact project package
 * 2. Universal Soul & Agent Builder — Compiles SOUL.md, SKILL.md, agent.json, and eval cases
 * 3. MCP & OAuth Integration — Configures Model Context Protocol and Composio tools
 * 4. UI Scaffolder — Generates a modern Next.js Vercel AI SDK chat dashboard
 * 5. Multi-Harness Packager — Exports portable skills for Claude, Cursor, and Antigravity
 * 
 * Usage:
 *   npx tsx scripts/master-rostr.ts plan <projectName>
 *   npx tsx scripts/master-rostr.ts agent <agentName>
 *   npx tsx scripts/master-rostr.ts mcp [servers...]
 *   npx tsx scripts/master-rostr.ts scaffold-ui [targetDir]
 *   npx tsx scripts/master-rostr.ts interactive
 */

import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";
import { generatePopPackage, slugify } from "../lib/rostr/pop";
import { compileUniversalAgent } from "../lib/rostr/soul-builder";
import { POPULAR_MCP_SERVERS, generateMcpConfigJson } from "../lib/rostr/mcp-builder";

const BRAND = `
╔═══════════════════════════════════════════════════════════════════╗
║                   MASTER ROSTR POWER AGENT                        ║
║   One Must Act (W=1.00) · POP Engine · PAL · Vercel AI SDK Backend║
╚═══════════════════════════════════════════════════════════════════╝
`;

function logBanner() {
  console.log(BRAND);
}

const isAutoYes = process.argv.includes("--yes") || process.argv.includes("-y") || !process.stdin.isTTY;

function prompt(question: string, defaultValue = ""): Promise<string> {
  if (isAutoYes) {
    return Promise.resolve(defaultValue);
  }
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim() || defaultValue);
    });
  });
}

/**
 * 1. POP Planner: Generates all 11 production artifacts
 */
async function handlePlanCommand(args: string[]) {
  logBanner();
  let projectName = args[0];
  if (!projectName) {
    projectName = await prompt("Enter Project Name: ");
  }
  if (!projectName) projectName = "Autonomous Growth Engine";

  const rawAsk = await prompt("Describe the raw ask / objective: ");
  const owner = await prompt("Lead Owner persona [default: Founder / Tech Lead]: ") || "Founder / Tech Lead";
  const primaryGoal = await prompt("Primary North Star KPI [default: Production Launch]: ") || "Launch verified production capability";

  console.log(`\n⏳ [POP Engine] Running PAL ➔ One Must Act (W = 1.00) ➔ 11 Artifacts for: "${projectName}"...`);

  const pkg = generatePopPackage({
    projectName,
    rawAsk: rawAsk || "Build an automated autonomous multi-agent operational platform.",
    owner,
    primaryGoal,
    timelineWeeks: 4,
  });

  const outputDir = path.resolve(process.cwd(), "projects", pkg.projectId);
  fs.mkdirSync(outputDir, { recursive: true });

  const artifactMap: Record<string, string> = {
    "01_INTENT_BRIEF.md": pkg.artifacts.intentBrief,
    "02_JTBD.md": pkg.artifacts.jtbdDocument,
    "03_KPI_TRACKING.md": pkg.artifacts.kpiTrackingFramework,
    "04_ARCHITECTURE.mmd": pkg.artifacts.architectureDiagram,
    "05_PROJECT_MASTER_DOC.md": pkg.artifacts.projectMasterDoc,
    "06_BUILD_GUIDE.md": pkg.artifacts.buildGuide,
    "07_EXECUTION_HANDOFF.ts": pkg.artifacts.executionHandoffScript,
    "08_PRD.md": pkg.artifacts.prd,
    "09_EXECUTIVE_OVERVIEW.md": pkg.artifacts.executiveOverviewDoc,
    "10_TASKS.md": pkg.artifacts.tasksExport,
    "11_SKILL.md": pkg.artifacts.subSkillPlaybook,
  };

  for (const [filename, content] of Object.entries(artifactMap)) {
    fs.writeFileSync(path.join(outputDir, filename), content, "utf8");
  }

  console.log(`\n✅ [SUCCESS] Complete 11-artifact POP package generated in:`);
  console.log(`   📁 ${outputDir}/\n`);
  for (const file of Object.keys(artifactMap)) {
    console.log(`   📄 ${file}`);
  }
  console.log(`\n📊 One Must Act Wholeness Score: ${(pkg.wholenessScore * 100).toFixed(0)}% (Ready for multipliers)\n`);
}

/**
 * 2. Universal Soul & Agent Builder
 */
async function handleAgentCommand(args: string[]) {
  logBanner();
  let name = args[0];
  if (!name) {
    name = await prompt("Enter Agent Name: ");
  }
  if (!name) name = "General Operations Agent";

  const role = await prompt("Agent Primary Role [e.g. Legal Counsel, Tax Specialist, Tour Booker]: ") || "Operations Specialist";
  const industry = await prompt("Industry / Vertical [e.g. Music, Logistics, SaaS, Real Estate]: ") || "Technology & Creator Economy";
  const mission = await prompt("Core Mission Statement: ") || "Execute end-to-end domain tasks with verified precision";
  const fieldsRaw = await prompt("Required Foundation Fields for W=1.00 (comma-separated): ") || "name, goal, targetDate";

  const requiredFields = fieldsRaw.split(",").map((s) => s.trim()).filter(Boolean);

  console.log(`\n⏳ [Soul Builder] Compiling SOUL.md, SKILL.md, and Agent Pack for: "${name}"...`);

  const agentPack = compileUniversalAgent({
    name,
    role,
    industry,
    mission,
    requiredFoundationFields: requiredFields,
    requiresSandbox: true,
  });

  const outputDir = path.resolve(process.cwd(), "agents", agentPack.slug);
  fs.mkdirSync(outputDir, { recursive: true });

  fs.writeFileSync(path.join(outputDir, "SOUL.md"), agentPack.soulMarkdown, "utf8");
  fs.writeFileSync(path.join(outputDir, "SKILL.md"), agentPack.skillMarkdown, "utf8");
  fs.writeFileSync(path.join(outputDir, "agent.json"), JSON.stringify(agentPack.packageJson, null, 2), "utf8");
  fs.writeFileSync(path.join(outputDir, "eval-cases.json"), JSON.stringify(agentPack.evalCases, null, 2), "utf8");
  fs.writeFileSync(
    path.join(outputDir, "PLATFORM_INSTRUCTIONS.md"),
    `# Platform Setup Instructions for ${name}\n\n${agentPack.platformInstructions.claudeProject}\n\n---\n\n${agentPack.platformInstructions.cursorRules}\n\n---\n\n${agentPack.platformInstructions.openInterpreter}`,
    "utf8"
  );

  console.log(`\n✅ [SUCCESS] Production Agent Pack compiled in:`);
  console.log(`   📁 ${outputDir}/\n`);
  console.log(`   📄 SOUL.md (Persona & Anti-Fabrication Invariants)`);
  console.log(`   📄 SKILL.md (Canonical Portable Playbook)`);
  console.log(`   📄 agent.json (Zod-validated Package Schema)`);
  console.log(`   📄 eval-cases.json (Automated LLM Regression Test Cases)`);
  console.log(`   📄 PLATFORM_INSTRUCTIONS.md (Claude Projects, Cursor, Open-Interpreter)\n`);
}

/**
 * 3. MCP & OAuth Integration Builder
 */
async function handleMcpCommand(args: string[]) {
  logBanner();
  console.log("Available Popular MCP & Composio Servers:");
  POPULAR_MCP_SERVERS.forEach((s, idx) => {
    console.log(`  [${idx + 1}] ${s.name} (${s.id}) — ${s.description}`);
  });

  let selected = args;
  if (!selected.length) {
    const raw = await prompt("\nEnter server numbers or slugs (comma-separated, e.g. 1, 2, 4): ");
    const indices = raw.split(",").map((s) => s.trim());
    selected = indices.map((idx) => {
      const num = parseInt(idx, 10);
      if (!isNaN(num) && POPULAR_MCP_SERVERS[num - 1]) {
        return POPULAR_MCP_SERVERS[num - 1].id;
      }
      return idx;
    });
  }

  const matched = POPULAR_MCP_SERVERS.filter((s) => selected.includes(s.id));
  if (!matched.length) {
    console.log("No valid servers chosen. Configuring default: Gmail, Drive, GitHub.");
    matched.push(POPULAR_MCP_SERVERS[0], POPULAR_MCP_SERVERS[1], POPULAR_MCP_SERVERS[3]);
  }

  const configJson = generateMcpConfigJson(matched);
  const outPath = path.resolve(process.cwd(), "mcp.json");
  fs.writeFileSync(outPath, configJson, "utf8");

  console.log(`\n✅ [SUCCESS] MCP Config generated at: ${outPath}\n`);
  console.log(configJson);
  console.log(`\n💡 To connect Composio OAuth: ensure COMPOSIO_API_KEY is set in .env.local\n`);
}

/**
 * 4. Scaffold Vercel AI Chat Dashboard UI
 */
async function handleScaffoldUiCommand(args: string[]) {
  logBanner();
  const cleanArgs = args.filter((a) => !a.startsWith("-"));
  const target = path.resolve(process.cwd(), cleanArgs[0] || "components/rostr");
  fs.mkdirSync(target, { recursive: true });

  const uiComponent = `'use client';
import React, { useState } from 'react';

export function MasterRostrDashboard() {
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([
    { role: 'assistant', content: 'Welcome to Master ROSTR. How can I architect or execute for you today?' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/rostr/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, userMsg] }),
      });
      const data = await res.text();
      setMessages((prev) => [...prev, { role: 'assistant', content: data }]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Connection failed.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[700px] max-w-4xl mx-auto border rounded-xl bg-neutral-950 text-neutral-100 shadow-2xl overflow-hidden font-sans">
      <div className="px-6 py-4 border-b border-neutral-800 bg-neutral-900/50 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            Master ROSTR Agent
          </h2>
          <p className="text-xs text-neutral-400">One Must Act (W=1.00) · POP 11-Artifacts · Vercel AI SDK</p>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={\`flex \${m.role === 'user' ? 'justify-end' : 'justify-start'}\`}>
            <div className={\`max-w-[80%] rounded-lg px-4 py-3 text-sm \${m.role === 'user' ? 'bg-blue-600 text-white' : 'bg-neutral-800 text-neutral-200 border border-neutral-700'}\`}>
              <p className="whitespace-pre-wrap">{m.content}</p>
            </div>
          </div>
        ))}
        {loading && <div className="text-xs text-neutral-500 animate-pulse">Running PAL ➔ Jev ➔ Tool Multipliers...</div>}
      </div>
      <form onSubmit={handleSubmit} className="p-4 border-t border-neutral-800 bg-neutral-900/40 flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Master ROSTR to plan a project, build an agent, or execute tasks..."
          className="flex-1 bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
        />
        <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition disabled:opacity-50">
          Execute
        </button>
      </form>
    </div>
  );
}
`;

  fs.writeFileSync(path.join(target, "MasterRostrDashboard.tsx"), uiComponent, "utf8");
  console.log(`\n✅ [SUCCESS] Master ROSTR Dashboard UI scaffolded at:`);
  console.log(`   📄 ${path.join(target, "MasterRostrDashboard.tsx")}\n`);
}

/**
 * Main Router
 */
async function main() {
  const [cmd, ...rest] = process.argv.slice(2);

  switch (cmd) {
    case "plan":
    case "pop":
      await handlePlanCommand(rest);
      break;
    case "agent":
    case "soul":
      await handleAgentCommand(rest);
      break;
    case "mcp":
      await handleMcpCommand(rest);
      break;
    case "ui":
    case "scaffold-ui":
      await handleScaffoldUiCommand(rest);
      break;
    case "interactive":
    default:
      logBanner();
      console.log("Select an action:");
      console.log("  [1] Run POP Project Planner (Produce 11-Artifact Package)");
      console.log("  [2] Build Custom Autonomous Agent (Soul + Skill + Eval Pack)");
      console.log("  [3] Configure MCP Servers & Composio OAuth");
      console.log("  [4] Scaffold Next.js Vercel AI Chat Dashboard UI");
      console.log("  [0] Exit\n");

      const choice = await prompt("Enter choice [1-4]: ");
      if (choice === "1") await handlePlanCommand([]);
      else if (choice === "2") await handleAgentCommand([]);
      else if (choice === "3") await handleMcpCommand([]);
      else if (choice === "4") await handleScaffoldUiCommand([]);
      else console.log("Exiting Master ROSTR CLI. Art Means Business.");
      break;
  }
}

main().catch((err) => {
  console.error("❌ [FATAL ERROR]:", err);
  process.exit(1);
});
