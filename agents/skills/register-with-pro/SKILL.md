---
name: register-with-pro
title: "PRO Registration"
owner_agent: legal-business-setup-agent
desk: legal
category: "Publishing & PRO"
price: "$15"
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
  system_one_prompt: "Does the user prompt intend to execute pro registration (register-with-pro)?"
---

# PRO Registration — Artispreneur Skill Package

> **Tagline:** Join ASCAP, BMI, or SESAC the right way — writer and publisher.  
> **Desk:** `legal` · **Specialist Agent:** `legal-business-setup-agent` · **Estimated Time:** 20 min · **Pricing:** $15

---

## 1. Executive Summary & Purpose

ASCAP, BMI, or SESAC — set up right the first time.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **PRO Registration** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Help me register with a PRO (ASCAP, BMI, or SESAC). Ask me where I'm based and whether I already have any deals first."*
- An artist needs to complete or update their **pro registration** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `register with pro`, `pro registration`, `publishing & pro`.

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
- **Country and whether you write/co-write your songs**
- **Any existing PRO, publisher, or admin deal**
- **Your legal name and any pen names**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Choose a PRO**
2. **Register as a writer**
3. **Decide on a publisher entity**
4. **Plan work registrations next**

### Agent Internal Execution Instructions
```text
Goal: the artist registered as a writer (and publisher if chosen).
1. Ask country, whether they write, existing PRO/publisher/admin deals, legal and pen names.
2. Compare ASCAP and BMI on what matters to them (both open to writers; SESAC is invitation-based). Tell them to confirm current fees/terms on each site.
3. Walk writer registration step by step; they submit on the PRO site.
4. Explain publisher shares and when a self-publishing entity or admin deal makes sense.
5. Next: register works (register-tracks-with-pro) and check The MLC/SoundExchange.
6. Call create_document (type "checklist").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Which PRO fits you (and why)
- Writer registration walkthrough
- Self-publishing entity decision
- Checklist of what to have ready

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- One PRO per writer per territory — checks for conflicts first
- You submit on the PRO's site
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Help me register with a PRO (ASCAP, BMI, or SESAC). Ask me where I'm based and whether I already have any deals first."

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
