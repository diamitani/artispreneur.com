/**
 * End-to-End Master ROSTR Execution & Benchmark Runner
 * 
 * Executes:
 * 1. "Pied Piper" Latency Collapse & Action Compression on the Master EPK Builder
 * 2. POP 11-Artifact Project Output Package generation
 * 3. Universal Soul & Agent Compiler (SOUL.md, SKILL.md, agent.json, eval-cases.json)
 * 4. MCP & Composio Integration Config Generation
 */

import * as fs from "fs";
import * as path from "path";
import { executeMasterEpkSkill } from "../lib/rostr/skills/durable-epk";
import { generatePopPackage } from "../lib/rostr/pop";
import { compileUniversalAgent } from "../lib/rostr/soul-builder";
import { POPULAR_MCP_SERVERS, generateMcpConfigJson } from "../lib/rostr/mcp-builder";

async function runFullExecution() {
  console.log("=================================================================");
  console.log("     MASTER ROSTR END-TO-END EXECUTION & BENCHMARK RUNNER        ");
  console.log("=================================================================\n");

  // -------------------------------------------------------------
  // TEST 1: "Pied Piper" Middle-Out Action Compression (EPK Skill)
  // -------------------------------------------------------------
  console.log("▶ [1/4] Executing 'Pied Piper' Action-Compressed EPK Builder...");
  const epkStart = Date.now();

  const epkResult = await executeMasterEpkSkill({
    artistName: "Luna Ray",
    genre: "Alt-R&B / Soul",
    bioFacts: "Chicago-based songwriter and producer. Debut EP 'Night Shift' (2025) opened for Jamila Woods at Thalia Hall. ~18k monthly Spotify listeners.",
    tracks: [
      { title: "Afterglow", isrc: "US-S1Z-25-00001", spotifyUrl: "https://spotify.com/track/afterglow" },
      { title: "Low Tide", isrc: "US-S1Z-25-00002" },
      { title: "Midnight Transit", isrc: "US-S1Z-25-00003" },
    ],
    pressQuotes: [
      { outlet: "Chicago Reader", quote: "Luna Ray crafts nocturnal alt-R&B with breathtaking vocal intimacy." },
    ],
    tourDates: [
      { venue: "Empty Bottle", city: "Chicago, IL", date: "Nov 15, 2026" },
      { venue: "Lincoln Hall", city: "Chicago, IL", date: "Dec 04, 2026" },
    ],
    bookingEmail: "booking@lunaraymusic.com",
    recipients: ["curator@editorialplaylisting.com", "talent@thaliahallchicago.com"],
  });

  const epkElapsed = Date.now() - epkStart;
  console.log(`  ✅ EPK Generation Status: ${epkResult.status}`);
  console.log(`  ⚡ Wall-clock Execution Time: ${epkElapsed}ms`);
  console.log(`  📄 HTML EPK Length: ${epkResult.epkHtml.length} characters`);
  if (epkResult.durableWorkflowId) {
    console.log(`  🔄 Diagrid Durable Workflow Registered: ${epkResult.durableWorkflowId}`);
  }

  // Save the EPK HTML deliverable
  const epkOutDir = path.resolve(process.cwd(), "public", "demo-epk");
  fs.mkdirSync(epkOutDir, { recursive: true });
  fs.writeFileSync(path.join(epkOutDir, "luna-ray-epk.html"), epkResult.epkHtml, "utf8");
  console.log(`  📁 Saved live EPK deliverable to: public/demo-epk/luna-ray-epk.html\n`);

  // -------------------------------------------------------------
  // TEST 2: POP Engine (11-Artifact Project Output Planner)
  // -------------------------------------------------------------
  console.log("▶ [2/4] Executing POP (Project Output Planner) 11-Artifact Engine...");
  const popPkg = generatePopPackage({
    projectName: "Apex Festival Tour 2027",
    rawAsk: "Coordinate a 12-city national summer tour with live EPK pitching, venue contracting, split sheet management, and ticketing budget.",
    owner: "Patrick Diamitani (Lead Operator)",
    primaryGoal: "Secure 12 headline festival slots with 100% contract and split verification",
    targetAudience: "Tour Managers, Booking Agents, and Venue Promoters",
    timelineWeeks: 6,
  });

  const popOutDir = path.resolve(process.cwd(), "projects", popPkg.projectId);
  fs.mkdirSync(popOutDir, { recursive: true });

  const artifactMap: Record<string, string> = {
    "01_INTENT_BRIEF.md": popPkg.artifacts.intentBrief,
    "02_JTBD.md": popPkg.artifacts.jtbdDocument,
    "03_KPI_TRACKING.md": popPkg.artifacts.kpiTrackingFramework,
    "04_ARCHITECTURE.mmd": popPkg.artifacts.architectureDiagram,
    "05_PROJECT_MASTER_DOC.md": popPkg.artifacts.projectMasterDoc,
    "06_BUILD_GUIDE.md": popPkg.artifacts.buildGuide,
    "07_EXECUTION_HANDOFF.ts": popPkg.artifacts.executionHandoffScript,
    "08_PRD.md": popPkg.artifacts.prd,
    "09_EXECUTIVE_OVERVIEW.md": popPkg.artifacts.executiveOverviewDoc,
    "10_TASKS.md": popPkg.artifacts.tasksExport,
    "11_SKILL.md": popPkg.artifacts.subSkillPlaybook,
  };

  for (const [filename, content] of Object.entries(artifactMap)) {
    fs.writeFileSync(path.join(popOutDir, filename), content, "utf8");
  }

  console.log(`  ✅ Generated 11 POP Artifacts in: projects/${popPkg.projectId}/`);
  console.log(`  📊 One Must Act Wholeness Score: ${(popPkg.wholenessScore * 100).toFixed(0)}%\n`);

  // -------------------------------------------------------------
  // TEST 3: Universal Soul & Agent Compiler
  // -------------------------------------------------------------
  console.log("▶ [3/4] Compiling Universal Autonomous Agent (Master Booking Counsel)...");
  const agentPack = compileUniversalAgent({
    name: "Master Booking Counsel",
    role: "Senior Talent Booker & Contract Negotiator",
    industry: "Live Music & Touring",
    mission: "Route tours, negotiate performance fees, draft riders, and ensure zero unverified promoter claims",
    requiredFoundationFields: ["artistName", "genre", "targetCities", "guaranteeMinUsd"],
    connectedApps: ["gmail", "google-calendar", "google-drive"],
    requiresSandbox: true,
    proFeature: true,
  });

  const agentOutDir = path.resolve(process.cwd(), "agents", agentPack.slug);
  fs.mkdirSync(agentOutDir, { recursive: true });
  fs.writeFileSync(path.join(agentOutDir, "SOUL.md"), agentPack.soulMarkdown, "utf8");
  fs.writeFileSync(path.join(agentOutDir, "SKILL.md"), agentPack.skillMarkdown, "utf8");
  fs.writeFileSync(path.join(agentOutDir, "agent.json"), JSON.stringify(agentPack.packageJson, null, 2), "utf8");
  fs.writeFileSync(path.join(agentOutDir, "eval-cases.json"), JSON.stringify(agentPack.evalCases, null, 2), "utf8");

  console.log(`  ✅ Compiled Agent Pack in: agents/${agentPack.slug}/`);
  console.log(`  📄 Created SOUL.md, SKILL.md, agent.json, and eval-cases.json\n`);

  // -------------------------------------------------------------
  // TEST 4: MCP & Composio Integration Config
  // -------------------------------------------------------------
  console.log("▶ [4/4] Generating MCP & Composio Integration Config...");
  const mcpConfig = generateMcpConfigJson(POPULAR_MCP_SERVERS);
  fs.writeFileSync(path.resolve(process.cwd(), "mcp.json"), mcpConfig, "utf8");
  console.log(`  ✅ Generated mcp.json with ${POPULAR_MCP_SERVERS.length} servers configured.\n`);

  console.log("=================================================================");
  console.log("🎉 ALL MASTER ROSTR EXECUTION BENCHMARKS COMPLETED SUCCESSFULLY!");
  console.log("=================================================================");
}

runFullExecution().catch((err) => {
  console.error("❌ Execution Error:", err);
  process.exit(1);
});
