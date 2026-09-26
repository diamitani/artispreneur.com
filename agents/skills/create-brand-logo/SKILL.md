---
name: create-brand-logo
title: "Brand Logo"
owner_agent: brand-strategist
desk: business
category: "Studio"
price: "$19"
minutes: 15
version: "1.0.0"
output_schema: schemas/agent-output.schema.json
tools:
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: promotion_pr
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: false
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute brand logo (create-brand-logo)?"
---

# Brand Logo — Artispreneur Skill Package

> **Tagline:** A logo brief a designer (or Canva) can execute on day one.  
> **Desk:** `business` · **Specialist Agent:** `brand-strategist` · **Estimated Time:** 15 min · **Pricing:** $19

---

## 1. Executive Summary & Purpose

Wordmark and lockup brief for your artist brand.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Brand Logo** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Help me create my artist logo: three concepts, typography, colors, and a brief I can hand to a designer or build in Canva. Ask me about my sound and references first."*
- An artist needs to complete or update their **brand logo** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `create brand logo`, `brand logo`, `studio`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `promotion_pr`.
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
- **Artist name and genre**
- **Visual references you love (and hate)**
- **Where the logo will live (streaming, merch, stage)**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Define the brand feel in three words**
2. **Develop three distinct concepts**
3. **Specify type, color, and lockups**
4. **Package a production brief**

### Agent Internal Execution Instructions
```text
Goal: a logo brief ready for a designer or Canva.
1. Ask for name, genre, audience, references, and uses (avatar, merch, stage screen).
2. Name the brand feel in three words.
3. Write three distinct concepts: idea, wordmark style, icon (if any), and why it fits.
4. Specify typography (named typefaces), a 3–5 color palette with hex codes, and horizontal/stacked/avatar lockups.
5. Remind them to run a trademark search before finalizing.
6. Call create_document (type "doc"). Suggest Export → Canva.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Brand positioning summary
- Three logo concepts described in detail
- Wordmark type and color recommendations
- Designer / Canva-ready brief

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Describes concepts — image generation isn't part of this skill yet
- Flags trademark checks before you commit
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Help me create my artist logo: three concepts, typography, colors, and a brief I can hand to a designer or build in Canva. Ask me about my sound and references first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "promotion_pr",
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
