---
name: rostr-agent-harness
description: >
  Autonomous QA testing, audit, and orchestration skill powered by the ROSTR Agent Harness by Patrick Diamitani (Diamitani Industries, Inc.).
  Builds and runs an autonomous QA Testing Agent that audits the Artispreneur backend: Middle-Out DAG wave action compression,
  Diagrid Catalyst durable workflows, One Must Act (W = 1.00) foundation wholeness, Calibrated Truth Guards (creative warmth vs. operational data rigor),
  and POP (Project Output Planner) 11-artifact package completeness.
---

# ROSTR Agent Harness & Artispreneur Backend QA Testing Skill

**Author:** Patrick Diamitani · Diamitani Industries, Inc.  
**Framework:** ROSTR Agent OS · One Must Act ($0 \to 1 \to 2\text{--}99 \to 100$) · Diagrid Catalyst · Vercel AI SDK  
**Target:** Autonomous QA Testing, Regression Audits, and Agent Orchestration on the Artispreneur Platform.

---

## 1. When to Use This Skill

Activate this skill whenever:
- The user asks to **audit, test, or QA the Artispreneur backend** or any agent harness.
- The user wants to **build an autonomous QA agent** to run regression tests and benchmarks.
- The user asks to **verify foundation wholeness ($W = 1.00$)** or troubleshoot serverless timeouts.
- The user wants to **test Diagrid durable workflows**, virtual actor sleep/resume, or human-in-the-loop approvals.
- The user wants to **enforce Calibrated Truth**: warm freedom for creative prose, but zero tolerance for hallucinating emails, venue addresses, calendar dates, or contract splits.
- The user needs to **run POP (Project Output Planner)** to generate the canonical 11-artifact package.

---

## 2. Core Architecture Components

| Component | Path / Location | Purpose |
|---|---|---|
| **Action Compressor** | `lib/rostr/compressor.ts` | "Pied Piper" Middle-Out DAG wave parallelization & latency collapse ($30\text{s} \to 11\text{ms}$). |
| **Diagrid Durable Client** | `lib/rostr/workflows/diagrid.ts` | Dapr Virtual Actors with zero-compute sleep and durable approval events. |
| **Calibrated Truth Guard** | `lib/rostr/truth-guard.ts` | Bifurcates creative warmth from operational entity verification (emails, venues, dates). |
| **POP 11-Artifact Engine** | `lib/rostr/pop.ts` | Guaranteed 11-artifact production package generated from any raw prompt. |
| **QA Testing Agent** | `lib/rostr/testing-agent.ts` | 17-point autonomous audit runner verifying full platform integrity. |
| **Soul Compiler** | `lib/rostr/soul-builder.ts` | Compiles portable `SOUL.md`, `SKILL.md`, and `agent.json` packages. |

---

## 3. How to Execute Backend QA Audits

### Method A: Run the Autonomous Testing Agent Suite
From the repository root:
```bash
npm run test:rostr
```
Or directly via `tsx`:
```bash
npx tsx tests/rostr-testing-agent.test.ts
```

### Method B: Programmatic QA Agent Invocation
To instantiate and run the testing agent inside any TypeScript script or route:

```typescript
import { testingAgent } from "@/lib/rostr/testing-agent";

async function runBackendAudit() {
  const report = await testingAgent.runFullAudit();
  console.log(`Audit Suite: ${report.suiteName}`);
  console.log(`Passed: ${report.passedChecks}/${report.totalChecks}`);
  console.log(`Compression Ratio: ${report.benchmarks.compressionRatio}x`);
  console.log(`Latency: ${report.benchmarks.compressorLatencyMs}ms`);

  for (const check of report.details) {
    console.log(`[${check.status}] ${check.check} ${check.note ? `(${check.note})` : ""}`);
  }
}
```

---

## 4. The 17-Point Audit Checklist

The Testing Agent autonomously evaluates these 17 critical system checkpoints:

1. **Boolean Short-Circuiting:** Ensures precondition shortcuts skip redundant nodes.
2. **DAG Wave Concurrency:** Ensures independent branches execute in parallel (`Promise.all`).
3. **Compression Ratio:** Verifies $> 1.0\times$ (typically $2.4\times - 3.1\times$) execution speedup.
4. **Serverless Budget Watchdog:** Ensures workflows stay under the $8,000\text{ms}$ serverless limit or hand off to Diagrid.
5. **Context Aggregation:** Confirms state propagates cleanly across waves.
6. **POP 11-Artifact Integrity:** Confirms all 11 canonical documents are generated with $> 50$ chars each.
7. **One Must Act Wholeness ($W = 1.00$):** Rejects broken foundations before multiplier execution.
8. **Master Doc Completeness:** Confirms all 14 enterprise sections (P&L ownership, Tech Stack, Key Sheet).
9. **Soul Builder Invariants:** Verifies anti-fabrication rules and spend limits in `SOUL.md`.
10. **Portable SKILL Frontmatter:** Ensures generated skills work in Claude Code, Cursor, Codex, and Antigravity.
11. **Agent Manifest Schema:** Confirms `agent.json` matches Artispreneur agent specification.
12. **Adversarial Eval Generation:** Verifies generation of adversarial test cases ($W = 0.0$ vs $W = 1.0$).
13. **Master Tool Registry:** Verifies all 6 core tools (`run_pop_planner`, `execute_sandbox`, etc.) are mounted.
14. **Diagrid Durable Fallback:** Confirms local and cloud durable dispatch succeed without crashing.
15. **Truth Guard Creative Freedom:** Grants 100% warmth and freedom for artist bios, lyrics, and brainstorming.
16. **Truth Guard Operational Detection:** Catches real-world emails, venue addresses, and calendar dates.
17. **Truth Guard Constructive Badging:** Emits non-blocking verification notices on unverified operational data.

---

## 5. Calibrated Truth Guard Policy

When auditing or building agents with this harness, follow Patrick Diamitani's **Calibrated Truth Rules**:

* **DO NOT** block or lecture the user on metaphors, artistic flair, artist bios, or visionary brainstorming. Keep the tone warm, confident, and energetic.
* **DO** strictly verify concrete operational entities:
  - `email`: Direct check against CRM / directory before outbound dispatch.
  - `venue_address`: Real physical street address check (no hallucinated street numbers).
  - `calendar_date`: Verified calendar hold before booking confirmation.
  - `financial_legal`: Signed split sheet percentage totaling exactly 100.00%.

---

## 6. Full Regression Verification

Always verify that backend tests pass before and after modifications:
```bash
# 1. Full deterministic platform tests (121 checks)
npm test

# 2. ROSTR Testing Agent audit (17 checks)
npm run test:rostr

# 3. TypeScript strict mode verification
npx tsc --noEmit
```

*Authored by Patrick Diamitani · Diamitani Industries, Inc. for Artispreneur.*
