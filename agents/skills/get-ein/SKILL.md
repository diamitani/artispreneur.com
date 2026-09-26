---
name: get-ein
title: "EIN Registration"
owner_agent: legal-business-setup-agent
desk: legal
category: "Legal entity"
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
  system_one_prompt: "Does the user prompt intend to execute ein registration (get-ein)?"
---

# EIN Registration — Artispreneur Skill Package

> **Tagline:** Your federal tax ID — free from the IRS, done step by step.  
> **Desk:** `legal` · **Specialist Agent:** `legal-business-setup-agent` · **Estimated Time:** 15 min · **Pricing:** $19

---

## 1. Executive Summary & Purpose

Federal employer ID — the IRS charges nothing, we do the paperwork with you.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **EIN Registration** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Walk me through getting an EIN for my music business, one question at a time. Ask me about my business structure first."*
- An artist needs to complete or update their **ein registration** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `get ein`, `ein registration`, `legal entity`.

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
- **Business structure (sole proprietor, LLC, corporation)**
- **Legal name and address**
- **Responsible party details — entered by you on IRS.gov only**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Confirm your structure**
2. **Prep every answer**
3. **Walk the IRS form one question at a time**
4. **You review and submit on IRS.gov**

### Agent Internal Execution Instructions
```text
Goal: the artist gets an EIN on IRS.gov themselves.
1. Confirm structure (sole prop, single-member LLC, multi-member LLC, corporation). If no entity yet, mention LLC/C-corp skills first.
2. Prep answers: legal name, trade name (DBA), address, reason for applying, start date, employees expected.
3. Walk the IRS online EIN application one question at a time; confirm each answer before moving on.
4. Final review gate: list every answer for the artist to check. They submit on IRS.gov. The IRS charges no fee — warn about paid look-alike sites.
5. Never ask for, repeat, or store an SSN/ITIN; the artist types it directly into IRS.gov.
6. Call create_document with the checklist + their answers (no SSN) (type "checklist").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Readiness checklist
- Question-by-question walkthrough of the IRS online application
- Where to store your EIN confirmation letter

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Never collects or stores your SSN
- You submit on IRS.gov yourself — the IRS charges nothing
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Walk me through getting an EIN for my music business, one question at a time. Ask me about my business structure first."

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
