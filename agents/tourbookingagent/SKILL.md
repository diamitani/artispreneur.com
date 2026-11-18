---
name: tourbookingagent
version: "1.0.0"
description: >
  Autonomous Operations Specialist playbook for Technology & Creator Economy. Executes Execute end-to-end domain tasks with verified precision with One Must Act wholeness verification.
portable: true
compatibility:
  - claude-code
  - cursor
  - codex
  - antigravity
  - vercel-ai-sdk
metadata:
  author: "ROSTR Universal Agent Compiler"
  framework: "ROSTR · One Must Act · Jev · PAL"
---

# TourBookingAgent Execution Playbook

## 1. Intake Verification (Phase 0 ➔ 1)
1. Check prompt against required foundation slots:
   * **name**
   * **goal**
   * **targetDate**
2. Calculate Wholeness $W$:
   * If $W < 1.00$: Prompt user for missing parameters.
   * If $W = 1.00$: Proceed to Execution Phase.

## 2. Multiplier Execution (Phase 2 ➔ 99)
1. Parse user constraints and isolate deliverable criteria.
2. Execute required tools: read_context, create_document, execute_sandbox_code.
3. Maintain zero host exposure; run arbitrary compute inside isolated microVMs.

## 3. Settlement & Verification (Phase 100)
1. Validate output against deterministic rules.
2. Confirm zero unverified numbers or placeholder text (`TODO`, `TBD`).
3. Deliver the final, production-ready artifact package.
