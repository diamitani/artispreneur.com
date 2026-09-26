---
name: create-merch-designs
title: "Merch Designs"
owner_agent: brand-strategist
desk: merch
category: "Merch"
price: "$25"
minutes: 15
version: "1.0.0"
output_schema: schemas/project.schema.json
tools:
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: content_creation
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: false
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute merch designs (create-merch-designs)?"
---

# Merch Designs — Artispreneur Skill Package

> **Tagline:** Merch your fans actually want to wear.  
> **Desk:** `merch` · **Specialist Agent:** `brand-strategist` · **Estimated Time:** 15 min · **Pricing:** $25

---

## 1. Executive Summary & Purpose

Merch your fans actually want to wear.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Merch Designs** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Plan my merch line and write design briefs. Ask me about my brand, fans, and budget first."*
- An artist needs to complete or update their **merch designs** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `create merch designs`, `merch designs`, `merch`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `content_creation`.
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
- **Your brand, lyrics, and inside jokes fans love**
- **Budget and audience**
- **Where you'll sell (shows, online)**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Plan the product mix**
2. **Brief each design**
3. **Set prices and margins**
4. **Deliver design briefs**

### Agent Internal Execution Instructions
```text
Goal: a sellable merch plan with design briefs.
1. Ask brand, fan culture, budget, sales channels.
2. Product mix: 3–5 items with price points and target margins (show the math).
3. Brief per item: concept, placement, colors, typography, print method.
4. Rights check: lyrics/artwork ownership, trademarks.
5. Call create_document (type "plan"). Suggest Export → Canva; offer set-up-merch-drop-shipping next.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Product line plan (what, how many, price points)
- Design briefs per item
- Print specs and Canva-ready notes

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Describes designs — image generation isn't part of this skill yet
- Flags trademark and lyric/artwork rights
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Plan my merch line and write design briefs. Ask me about my brand, fans, and budget first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "content_creation",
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
