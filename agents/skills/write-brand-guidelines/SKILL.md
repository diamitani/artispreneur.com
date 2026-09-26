---
name: write-brand-guidelines
title: "Brand Guidelines"
owner_agent: brand-strategist
desk: business
category: "Studio"
price: "$29"
minutes: 20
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
  system_one_prompt: "Does the user prompt intend to execute brand guidelines (write-brand-guidelines)?"
---

# Brand Guidelines — Artispreneur Skill Package

> **Tagline:** Your brand bible: voice, visuals, and rules everyone follows.  
> **Desk:** `business` · **Specialist Agent:** `brand-strategist` · **Estimated Time:** 20 min · **Pricing:** $29

---

## 1. Executive Summary & Purpose

Voice, palette, type, and merch rules — your brand bible.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Brand Guidelines** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Write my artist brand guidelines: voice, palette, type, logo usage, and social rules. Ask me about my current visuals and vibe first."*
- An artist needs to complete or update their **brand guidelines** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `write brand guidelines`, `brand guidelines`, `studio`.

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
- **Existing logo, colors, and fonts (if any)**
- **Three words you want fans to feel**
- **Examples of posts or visuals you're proud of**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Capture your identity**
2. **Codify voice with do/don't examples**
3. **Lock visual rules**
4. **Deliver a shareable brand guide**

### Agent Internal Execution Instructions
```text
Goal: a brand guide collaborators can follow without asking.
1. Ask for current logo/colors/fonts, audience, three feeling words, and good/bad examples.
2. Write: brand story (100 words), positioning line, voice rules (5 do's, 5 don'ts with example sentences).
3. Visual rules: palette with hex + usage ratio, type hierarchy, logo clear space and misuse.
4. Channel rules: social, merch, press photos, collaborator checklist.
5. Call create_document (type "doc"). Suggest Export → Google Slides or PowerPoint for sharing.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Brand story and positioning
- Voice & tone rules with examples
- Palette, type, and logo usage
- Social, merch, and press rules

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Builds on what you already have — no forced rebrand
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Write my artist brand guidelines: voice, palette, type, logo usage, and social rules. Ask me about my current visuals and vibe first."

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
