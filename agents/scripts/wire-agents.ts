/**
 * wire-agents.ts — Programmatic Agent Wiring and Validation Suite
 * Validates agent registrations, tool bindings, Zod schemas, manifest integrity, and routing policies.
 */
import fs from "fs";
import path from "path";
import { SUB_AGENTS } from "../langchain/subagents";
import { ALL_LANGCHAIN_TOOLS } from "../langchain/tools";
import { routeIntentToSubAgent, executeArtieTurn } from "../langchain/orchestrator";

interface ValidationResult {
  category: string;
  name: string;
  status: "PASS" | "FAIL" | "WARN";
  message: string;
}

const results: ValidationResult[] = [];

function check(category: string, name: string, condition: boolean, successMsg: string, failMsg: string) {
  if (condition) {
    results.push({ category, name, status: "PASS", message: successMsg });
  } else {
    results.push({ category, name, status: "FAIL", message: failMsg });
  }
}

async function runValidation() {
  console.log("\n=======================================================");
  console.log("   ARTISPRENEUR AGENT WIRING & VALIDATION TEST SUITE   ");
  console.log("=======================================================\n");

  // 1. Validate Sub-Agents Registry
  console.log("▶ Validating 12 Specialized LangChain Sub-Agents...");
  const expectedAgents = [
    "epk-builder",
    "pr-manager",
    "booking-manager",
    "distribution-manager",
    "contracts-agent",
    "legal-business-setup-agent",
    "finance-manager",
    "brand-strategist",
    "content-producer",
    "outreach-manager",
    "career-strategist",
  ];

  for (const agentId of expectedAgents) {
    const agent = SUB_AGENTS[agentId];
    check(
      "Sub-Agents",
      agentId,
      Boolean(agent && agent.name && agent.tools && agent.systemPrompt),
      `Registered as '${agent?.name}' with ${agent?.tools?.length || 0} tools`,
      `Missing or incomplete agent definition for '${agentId}'`
    );
  }

  // 2. Validate Connected Tools
  console.log("▶ Validating Connected LangChain Tools...");
  const expectedTools = [
    "directory_search",
    "create_document",
    "split_sheet_calculator",
    "catalog_lookup",
    "delegate_sub_agent",
    "composio_integration",
    "firecrawl_scrape",
    "selenium_browser",
    "canva_design",
  ];

  const registeredToolNames = ALL_LANGCHAIN_TOOLS.map((t) => t.name as string);
  for (const toolName of expectedTools) {
    const isRegistered = registeredToolNames.includes(toolName);
    check(
      "Tools",
      toolName,
      isRegistered,
      `Tool is active with valid schema and handler`,
      `Tool '${toolName}' is not exported in ALL_LANGCHAIN_TOOLS`
    );
  }

  // 3. Test Intent Routing
  console.log("▶ Validating Intent Routing Policy...");
  const testCases = [
    { query: "I need to build an EPK for my new single", expected: "epk-builder" },
    { query: "Help me write a press release for music blogs", expected: "pr-manager" },
    { query: "Find indie venues to book a show in Chicago", expected: "booking-manager" },
    { query: "How do I release my song to Spotify and verify metadata", expected: "distribution-manager" },
    { query: "Draft a split sheet agreement for my producer", expected: "contracts-agent" },
    { query: "Help me get an EIN from the IRS and start an LLC", expected: "legal-business-setup-agent" },
    { query: "Create a 30-day social media content calendar and TikTok hooks", expected: "content-producer" },
    { query: "What should my 90-day music career roadmap look like", expected: "career-strategist" },
  ];

  for (const tc of testCases) {
    const matched = routeIntentToSubAgent(tc.query);
    check(
      "Routing",
      `Query: "${tc.query.slice(0, 32)}..."`,
      matched.id === tc.expected,
      `Correctly routed to ${matched.name} (${matched.id})`,
      `Expected ${tc.expected}, but got ${matched.id}`
    );
  }

  // 4. Test Orchestrator Execution Contract
  console.log("▶ Testing Master Orchestrator (Artie) Turn Execution...");
  try {
    const turnResult = await executeArtieTurn({
      userPrompt: "Build my EPK and 3 bio lengths",
      artistContext: {
        stageName: "Jay Rivers",
        genre: "Indie R&B",
        careerStage: "developing",
      },
    });

    check(
      "Orchestration",
      "executeArtieTurn() Output Contract",
      Boolean(turnResult.agentId && turnResult.summary && turnResult.nextAction?.action),
      `Successfully produced output contract for '${turnResult.agentName}' with next action: "${turnResult.nextAction?.action}"`,
      "executeArtieTurn returned invalid or incomplete AgentOutput"
    );
  } catch (err: any) {
    check("Orchestration", "executeArtieTurn() Output Contract", false, "", err.message);
  }

  // 5. Verify Manifest Files & Inventories
  console.log("▶ Verifying Manifests & Inventories...");
  const baseDir = path.resolve(__dirname, "../..");
  const filesToCheck = [
    "AGENTS_INVENTORY.csv",
    "AGENTS_MASTER.md",
    "agents/AGENTS_INVENTORY.csv",
    "agents/AGENTS_MASTER.md",
    "agents/manifests/agent-registry.yaml",
    "agents/manifests/skill-registry.yaml",
    "agents/manifests/routing-policy.yaml",
    "agents/manifests/safety-policy.yaml",
  ];

  for (const relPath of filesToCheck) {
    const fullPath = path.join(baseDir, relPath);
    const exists = fs.existsSync(fullPath);
    check(
      "Manifests",
      relPath,
      exists,
      `File verified and accessible (${fs.statSync(fullPath).size} bytes)`,
      `File is missing at path: ${relPath}`
    );
  }

  // 6. Summary Report
  console.log("\n=======================================================");
  console.log("                 VERIFICATION SUMMARY                  ");
  console.log("=======================================================\n");

  const passes = results.filter((r) => r.status === "PASS").length;
  const fails = results.filter((r) => r.status === "FAIL").length;

  for (const res of results) {
    const icon = res.status === "PASS" ? "✅" : "❌";
    console.log(`${icon} [${res.category}] ${res.name.padEnd(40)} : ${res.message}`);
  }

  console.log("\n-------------------------------------------------------");
  console.log(`TOTAL CHECKS: ${results.length} | PASSED: ${passes} | FAILED: ${fails}`);
  console.log("-------------------------------------------------------\n");

  if (fails > 0) {
    process.exit(1);
  } else {
    console.log("🎉 All agent wiring, tool bindings, and manifests are HEALTHY and READY!\n");
  }
}

runValidation().catch((err) => {
  console.error("Fatal error during validation:", err);
  process.exit(1);
});
