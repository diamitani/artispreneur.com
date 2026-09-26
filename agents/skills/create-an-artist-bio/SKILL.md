---
name: create-an-artist-bio
title: "Artist Bio Writer"
owner_agent: brand-strategist
desk: press
category: "Studio"
price: "$12"
minutes: 10
version: "1.0.0"
output_schema: schemas/agent-output.schema.json
tools:
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: epk_builder
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: true
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute artist bio writer (create-an-artist-bio)?"
---

# Artist Bio Writer — Artispreneur Skill Package

> **Tagline:** One story, told at every length you'll ever need.  
> **Desk:** `press` · **Specialist Agent:** `brand-strategist` · **Estimated Time:** 10 min · **Pricing:** $12

---

## 1. Executive Summary & Purpose

50, 150, and 400-word bios — one story, every format.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Artist Bio Writer** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Write my artist bio in every length: tagline, 50-word, 150-word Spotify bio, and 400-word press bio. Ask me for my name, genre, and biggest credits first."*
- An artist needs to complete or update their **artist bio writer** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `create an artist bio`, `artist bio writer`, `studio`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `epk_builder`.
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
- **Artist name, genre, and city**
- **Origin story and influences**
- **Biggest credits (releases, shows, collaborators, press)**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Interview you for the story and credits**
2. **Find the through-line**
3. **Write all four lengths in one voice**
4. **Deliver to your Library**

### Agent Internal Execution Instructions
```text
Goal: four bios that tell one consistent story.
1. Ask for name, genre, city, origin, influences, and 2–5 real credits.
2. Find one through-line (what makes this artist specific).
3. Write: tagline (≤15 words), 50-word, 150-word (Spotify), 400-word (press). Third person, present tense, concrete details.
4. Call create_document with all four under headings (type "bio").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- One-line tagline
- 50-word short bio
- 150-word Spotify bio
- 400-word press bio

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Uses only facts you provide
- No hype adjectives or invented milestones
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Write my artist bio in every length: tagline, 50-word, 150-word Spotify bio, and 400-word press bio. Ask me for my name, genre, and biggest credits first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "epk_builder",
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
