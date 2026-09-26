---
name: open-business-bank-account
title: "Business Bank Account"
owner_agent: finance-manager
desk: finance
category: "Finance"
price: "$12"
minutes: 10
version: "1.0.0"
output_schema: schemas/project.schema.json
tools:
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: business_legal
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: false
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute business bank account (open-business-bank-account)?"
---

# Business Bank Account — Artispreneur Skill Package

> **Tagline:** Walk into the bank (or app) with everything they'll ask for.  
> **Desk:** `finance` · **Specialist Agent:** `finance-manager` · **Estimated Time:** 10 min · **Pricing:** $12

---

## 1. Executive Summary & Purpose

Bank-ready checklist and setup walkthrough.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Business Bank Account** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Get me ready to open a business bank account for my music. Ask me my business type and how I get paid first."*
- An artist needs to complete or update their **business bank account** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `open business bank account`, `business bank account`, `finance`.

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
- **Entity type and state**
- **Monthly income and how you get paid (DSPs, shows, merch)**
- **Banking preferences**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **List required documents**
2. **Compare what matters (fees, deposits, integrations)**
3. **Plan your account structure**

### Agent Internal Execution Instructions
```text
Goal: a bank-ready checklist and account plan.
1. Ask entity type, state, income sources, volume, and online vs. branch preference.
2. Document checklist by entity: ID, EIN letter (or SSN for sole props — they bring it, you never collect it), formation docs, operating agreement, DBA if used.
3. Comparison criteria: monthly fees, minimums, deposit methods (payouts from distributors/PayPal/Stripe), accounting integrations, FDIC insurance.
4. Suggest structure: operating checking + tax savings (set aside a % of income) + business card.
5. Call create_document (type "checklist").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Document checklist for your entity type
- Questions to ask any bank
- Account setup plan (checking, savings for taxes, card)

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- No specific bank endorsements — criteria you can apply anywhere
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Get me ready to open a business bank account for my music. Ask me my business type and how I get paid first."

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
