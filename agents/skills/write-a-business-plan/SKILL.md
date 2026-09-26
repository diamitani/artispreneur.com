---
name: write-a-business-plan
title: "Business Plan"
owner_agent: career-strategist
desk: finance
category: "Finance"
price: "$39"
minutes: 30
version: "1.0.0"
output_schema: schemas/project.schema.json
tools:
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: business_legal
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: true
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute business plan (write-a-business-plan)?"
---

# Business Plan — Artispreneur Skill Package

> **Tagline:** A real plan with real numbers — for you, a partner, or a lender.  
> **Desk:** `finance` · **Specialist Agent:** `career-strategist` · **Estimated Time:** 30 min · **Pricing:** $39

---

## 1. Executive Summary & Purpose

A real plan for your music business.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Business Plan** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Write my music business plan with real numbers. Ask me about my current income, costs, and goals first."*
- An artist needs to complete or update their **business plan** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `write a business plan`, `business plan`, `finance`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `business_legal`.
- **Claim Verification:** `Active` — detects numeric streaming statistics, chart awards, or press quotes requiring factual sourcing.
- **Compute Sandbox:** `Not required`.
- **Pro Entitlement:** `Standard one-time or subscription access`.

### B. Vercel AI Gateway Streaming Model Execution
Once validated, execution routes through the Vercel AI Gateway (`AI_GATEWAY_API_KEY`):
- **Model:** `openai/gpt-4o-mini` (or configured `AI_MODEL`).
- **Streaming & Tools:** Dispatches tool calls (`create_document`) to generate structured deliverables directly into the artist's Library.
- **Fail-Safe Contract:** If the AI Gateway is temporarily unreachable, execution degrades gracefully to deterministic heuristic playbooks.

---

## 4. Required Artist Inputs

Before drafting or finalizing, interview the artist for the following details:
- **Current income by source**
- **Monthly costs**
- **Goals for the next 12 months**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Baseline where you are**
2. **Model revenue and costs**
3. **Set milestones**
4. **Write the plan**

### Agent Internal Execution Instructions
```text
Goal: a credible, numbers-first business plan.
1. Ask current income by stream, monthly costs, audience size (only what they know), goals, and who the plan is for.
2. Sections: executive summary, artist/market positioning, revenue streams, 12-month projection table (state every assumption), cost budget, break-even, marketing plan, milestones with dates, KPIs.
3. Show the math. Label estimates as estimates.
4. Call create_document (type "plan"). Suggest Export → Google Slides for a pitch version.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- One-page executive summary
- Revenue streams and 12-month projections
- Costs, budget, and break-even
- Milestones and KPIs

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Projections use your inputs with stated assumptions — nothing invented
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Write my music business plan with real numbers. Ask me about my current income, costs, and goals first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "business_legal",
  "departmentConfidence": 0.96,
  "hasUnverifiedClaims": true,
  "needsSandbox": false,
  "requiresPro": false
}
```

### Step 2: Agent Response (via Vercel AI Gateway)
The agent opens with an encouraging, professional tone, asks the necessary clarifying questions from **Section 4**, verifies prerequisites, and guides the artist through the structured steps.

### Step 3: Tool Invocation & Delivery
The agent executes the required tool call (e.g. `create_document`), linking the finished deliverable to the artist's workspace Library.

---
*Artispreneur Skill Specification · Version 1.0.0 · Art Means Business.*
