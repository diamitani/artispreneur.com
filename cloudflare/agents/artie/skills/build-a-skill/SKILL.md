---
schema: artispreneur.skill/v1
id: build-a-skill
name: Build A Skill
maturity: needs-tools
blocked_by: platform skill-registration tooling
deliverable: "Upon completion, this skill compiles and saves the following items into the user's Library:"
source: agents/skills/build-a-skill/SKILL.md
specialist: artist-success-orchestrator
---

# Build a Skill — Artispreneur Skill Package

> **Tagline:** Turn your workflow into a skill you can reuse, share, or sell.  
> **Desk:** `main` · **Specialist Agent:** `artist-success-orchestrator` · **Estimated Time:** 20 min · **Pricing:** $19

---

## 1. Executive Summary & Purpose

Turn your workflow into a sellable skill.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Build a Skill** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Help me turn one of my workflows into a reusable AI skill. Ask me what the workflow is and what a great result looks like first."*
- An artist needs to complete or update their **build a skill** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `build a skill`, `build a skill`, `meta`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `general_inquiry`.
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
- **The workflow you repeat (step by step)**
- **What a great result looks like**
- **Mistakes to avoid**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Interview you on the workflow**
2. **Structure it into a playbook**
3. **Add guardrails**
4. **Deliver a SKILL.md**

### Agent Internal Execution Instructions
```text
Goal: a portable SKILL.md.
1. Ask the workflow step by step, inputs, output, quality bar, and failure modes.
2. Write a SKILL.md: YAML frontmatter (name: lowercase-hyphenated, description: when to use it in one sentence), then Goal, Ask first, Steps, Deliverable, Never.
3. Strip personal data/secrets.
4. Explain packaging: a folder with SKILL.md works in Claude Code (skills/<name>/SKILL.md) and similar harnesses.
5. Call create_document with the SKILL.md (type "doc").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- A complete SKILL.md (name, description, playbook)
- Inputs, steps, and guardrails
- Packaging notes for Claude and other AI harnesses

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Keeps your private data out of the published skill
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Help me turn one of my workflows into a reusable AI skill. Ask me what the workflow is and what a great result looks like first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "general_inquiry",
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


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
