import test from "node:test";
import assert from "node:assert/strict";
import { testingAgent } from "../lib/rostr/testing-agent";

test("ROSTR Apex Testing Agent: Verifies full system integrity end-to-end", async () => {
  console.log("\n🕵️‍♂️ [TESTING AGENT] Launching complete autonomous system audit...");
  
  const report = await testingAgent.runFullAudit();

  console.log(`\n📊 [AUDIT REPORT] Suite: ${report.suiteName}`);
  console.log(`   Passed Checks: ${report.passedChecks}/${report.totalChecks}`);
  console.log(`   Compression Ratio: ${report.benchmarks.compressionRatio}x`);
  console.log(`   POP Generation Latency: ${report.benchmarks.popGenerationMs}ms`);
  console.log(`   Soul Compile Latency: ${report.benchmarks.soulCompileMs}ms`);

  for (const detail of report.details) {
    const symbol = detail.status === "PASS" ? "✅" : "❌";
    console.log(`   ${symbol} ${detail.check} ${detail.note ? `(${detail.note})` : ""}`);
  }

  assert.equal(report.failedChecks, 0, `All checks must pass. Failed: ${report.failedChecks}`);
  assert.equal(report.passed, true, "Testing Agent full audit must report overall passed = true");
  assert.ok(report.benchmarks.compressionRatio > 1.0, "Action compression ratio must be greater than 1.0x");
});
