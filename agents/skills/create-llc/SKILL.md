---
name: create-llc
title: "LLC Formation"
owner_agent: legal-business-setup-agent
desk: legal
category: "Legal entity"
price: "$49"
minutes: 25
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
  system_one_prompt: "Does the user prompt intend to execute llc formation (create-llc)?"
---

# LLC Formation — Artispreneur Skill Package

> **Tagline:** Separate your music money from your personal money.  
> **Desk:** `legal` · **Specialist Agent:** `legal-business-setup-agent` · **Estimated Time:** 25 min · **Pricing:** $49

---

## 1. Executive Summary & Purpose

Your LLC filing in motion, state fees only.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **LLC Formation** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Walk me through forming an LLC for my music business. Ask me which state I'm in and whether I have partners first."*
- An artist needs to complete or update their **llc formation** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `create llc`, `llc formation`, `legal entity`.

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
- **State you live and operate in**
- **Solo or with partners**
- **Business name ideas**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Pick the formation state**
2. **Check name availability steps**
3. **Walk the state filing**
4. **Plan everything after approval**

### Agent Internal Execution Instructions
```text
Goal: an LLC filing in motion.
1. Ask state, solo vs. partners, name ideas, and whether they already have an EIN or DBA.
2. Explain why most artists file in their home state; note any annual report/franchise obligations exist and must be checked on the state site.
3. Steps: name search on the Secretary of State site, registered agent, articles of organization, filing fee (tell them to confirm the current fee on the state site), operating agreement.
4. Outline an operating agreement (ownership, management, profit splits, what happens if a member leaves).
5. After approval: EIN (get-ein skill), business bank account, PRO publisher entity, bookkeeping.
6. Call create_document (type "checklist"). General information, not legal advice — review anything binding with a lawyer.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- State-by-state filing plan for your state
- Operating agreement outline
- Post-filing checklist (EIN, bank, PRO publisher, DBA)

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- State fees vary — shown as a range to verify on your state's site
- General information, not legal advice — review anything binding with a lawyer.
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Walk me through forming an LLC for my music business. Ask me which state I'm in and whether I have partners first."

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
