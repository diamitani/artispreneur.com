---
name: create-split-sheet-agreement
title: "Split Sheet Agreement"
owner_agent: contracts-agent
desk: legal
category: "Contracts"
price: "$19"
minutes: 10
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
  system_one_prompt: "Does the user prompt intend to execute split sheet agreement (create-split-sheet-agreement)?"
---

# Split Sheet Agreement — Artispreneur Skill Package

> **Tagline:** Everyone's share, in writing, before the song blows up.  
> **Desk:** `legal` · **Specialist Agent:** `contracts-agent` · **Estimated Time:** 10 min · **Pricing:** $19

---

## 1. Executive Summary & Purpose

Writer and producer splits, documented right.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Split Sheet Agreement** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Draft a split sheet for my song. Ask me the title, every collaborator, their role, and the agreed percentages first."*
- An artist needs to complete or update their **split sheet agreement** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `create split sheet agreement`, `split sheet agreement`, `contracts`.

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
- **Song title and date**
- **Every contributor, their role, and agreed percentage**
- **PRO and publisher info (if known)**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Collect contributors and roles**
2. **Check splits total exactly 100%**
3. **Fill PRO/publisher fields**
4. **Deliver a signable draft**

### Agent Internal Execution Instructions
```text
Goal: a signable split sheet.
1. Ask for song title, date, each writer/producer, role, agreed %, PRO, IPI, and publisher.
2. Verify the writer shares total exactly 100% (and master/producer points separately if relevant). If not, stop and resolve.
3. Build the sheet: song info, table of contributors, publisher/PRO fields, signature + date lines for everyone.
4. Add 3 talking points for raising splits early and a note: General information, not legal advice — review anything binding with a lawyer.
5. Call create_document (type "contract").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Split sheet with writers, roles, and percentages
- PRO/IPI and publisher fields
- Signature and date block
- How-to-bring-it-up talking points

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Won't finalize unless splits total 100%
- General information, not legal advice — review anything binding with a lawyer.
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Draft a split sheet for my song. Ask me the title, every collaborator, their role, and the agreed percentages first."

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
