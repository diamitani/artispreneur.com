---
name: register-tracks-with-pro
title: "Track Registration"
owner_agent: legal-business-setup-agent
desk: legal
category: "Publishing & PRO"
price: "$19"
minutes: 15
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
  system_one_prompt: "Does the user prompt intend to execute track registration (register-tracks-with-pro)?"
---

# Track Registration — Artispreneur Skill Package

> **Tagline:** Register every song so royalties can actually find you.  
> **Desk:** `legal` · **Specialist Agent:** `legal-business-setup-agent` · **Estimated Time:** 15 min · **Pricing:** $19

---

## 1. Executive Summary & Purpose

Register your works so royalties find you.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Track Registration** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Help me register my songs with my PRO. Ask me for each song's title, writers, and splits first."*
- An artist needs to complete or update their **track registration** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `register tracks with pro`, `track registration`, `publishing & pro`.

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
- **Song titles, writers, and splits**
- **Each writer's PRO and IPI (if known)**
- **Release info (ISRC, release date)**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Collect song data**
2. **Verify splits total 100%**
3. **Walk the registration**
4. **Track confirmations**

### Agent Internal Execution Instructions
```text
Goal: every song registered correctly.
1. Ask for each work: title, alternate titles, writers + roles + splits, each writer's PRO/IPI, publisher, ISRC/release date.
2. Verify writer splits total 100% per song; resolve before continuing (point to create-split-sheet-agreement if undocumented).
3. Walk the PRO's work registration form step by step; they submit.
4. Build a registration tracker (song, date submitted, work ID, status).
5. Call create_document (type "checklist").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Work registration sheet per song
- Split and IPI verification
- Registration walkthrough for your PRO

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Won't register splits that don't total 100%
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Help me register my songs with my PRO. Ask me for each song's title, writers, and splits first."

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
