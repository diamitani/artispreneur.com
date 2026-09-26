---
name: set-up-merch-drop-shipping
title: "Merch Fulfillment"
owner_agent: brand-strategist
desk: merch
category: "Merch"
price: "$25"
minutes: 20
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
  system_one_prompt: "Does the user prompt intend to execute merch fulfillment (set-up-merch-drop-shipping)?"
---

# Merch Fulfillment — Artispreneur Skill Package

> **Tagline:** Print-on-demand merch with zero inventory risk.  
> **Desk:** `merch` · **Specialist Agent:** `brand-strategist` · **Estimated Time:** 20 min · **Pricing:** $25

---

## 1. Executive Summary & Purpose

Print-on-demand merch with zero inventory.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Merch Fulfillment** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Set up print-on-demand merch for me. Ask me where I want to sell and my target prices first."*
- An artist needs to complete or update their **merch fulfillment** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `set up merch drop shipping`, `merch fulfillment`, `merch`.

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
- **Your designs (or design briefs)**
- **Where you want to sell (your site, Shopify, Bandcamp)**
- **Target price points**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Choose a POD approach**
2. **Connect it to your store**
3. **Price for margin**
4. **Launch the drop**

### Agent Internal Execution Instructions
```text
Goal: a POD store ready to launch.
1. Ask storefront, designs, price targets, regions.
2. Compare POD options on criteria (product catalog, print quality, base cost, shipping regions, store integrations) — tell them to verify current pricing.
3. Setup steps: create account, upload designs/mockups, connect storefront, shipping and tax settings, test order.
4. Margin table: base cost, shipping, platform fees, retail, profit.
5. Launch checklist + announcement posts. Call create_document (type "checklist").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Print-on-demand platform comparison criteria
- Store setup steps
- Pricing and margin calculator
- Launch checklist

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Shows margin math before you set prices
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Set up print-on-demand merch for me. Ask me where I want to sell and my target prices first."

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
