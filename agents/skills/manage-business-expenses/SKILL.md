---
name: manage-business-expenses
title: "Expense Manager"
owner_agent: finance-manager
desk: finance
category: "Finance"
price: "$15"
minutes: 15
version: "1.0.0"
output_schema: schemas/agent-output.schema.json
tools:
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: business_legal
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: false
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute expense manager (manage-business-expenses)?"
---

# Expense Manager — Artispreneur Skill Package

> **Tagline:** Know where every dollar goes — and keep the receipts that save you taxes.  
> **Desk:** `finance` · **Specialist Agent:** `finance-manager` · **Estimated Time:** 15 min · **Pricing:** $15

---

## 1. Executive Summary & Purpose

Track every dollar your music business spends.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Expense Manager** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Set up expense tracking for my music business: categories, a tracker, and a simple weekly routine. Ask me what I spend on now first."*
- An artist needs to complete or update their **expense manager** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `manage business expenses`, `expense manager`, `finance`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `business_legal`.
- **Claim Verification:** `Bypassed` — detects numeric streaming statistics, chart awards, or press quotes requiring factual sourcing.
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
- **What you spend on now (studio, gear, travel, promo, software)**
- **Current tools (app, spreadsheet, nothing)**
- **How you get paid**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Build your category list**
2. **Set up the tracker**
3. **Create the weekly routine**

### Agent Internal Execution Instructions
```text
Goal: a system the artist will actually use.
1. Ask current spending, tools, income streams.
2. Categories: studio/production, gear, software, marketing/ads, travel, merch COGS, contractors (collect W-9s), fees (distribution, PRO), home office, education.
3. Tracker: a table with date, vendor, category, amount, payment method, receipt link, business purpose.
4. Routine: weekly 15 minutes (log, snap receipts, reconcile), monthly review, quarterly tax set-aside check.
5. Call create_document (type "budget"). General information, not tax advice — confirm with a CPA or tax professional.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Expense categories built for musicians
- Tracking template (spreadsheet-ready)
- Weekly 15-minute money routine

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- General information, not tax advice — confirm with a CPA or tax professional.
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Set up expense tracking for my music business: categories, a tracker, and a simple weekly routine. Ask me what I spend on now first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "business_legal",
  "departmentConfidence": 0.96,
  "hasUnverifiedClaims": false,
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
