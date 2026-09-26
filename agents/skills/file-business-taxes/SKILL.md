---
name: file-business-taxes
title: "Business Tax Filing"
owner_agent: finance-manager
desk: finance
category: "Finance"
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
  system_one_prompt: "Does the user prompt intend to execute business tax filing (file-business-taxes)?"
---

# Business Tax Filing — Artispreneur Skill Package

> **Tagline:** Get organized for tax season instead of panicking through it.  
> **Desk:** `finance` · **Specialist Agent:** `finance-manager` · **Estimated Time:** 25 min · **Pricing:** $49

---

## 1. Executive Summary & Purpose

File your business taxes without the headache.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Business Tax Filing** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Help me get my music business taxes organized. Ask me my business structure and income sources first."*
- An artist needs to complete or update their **business tax filing** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `file business taxes`, `business tax filing`, `finance`.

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
- **Business structure**
- **Income sources and the forms you received**
- **Expenses by category (or your tracker)**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Identify likely filings**
2. **Gather documents**
3. **Review deductions**
4. **Prep your CPA handoff or DIY plan**

### Agent Internal Execution Instructions
```text
Goal: an organized tax packet and CPA handoff.
1. Ask structure, income sources (DSP/distributor 1099s, PRO statements, shows, merch, sync), and expense records.
2. Explain which forms usually apply (e.g., US sole props/single-member LLCs commonly report on Schedule C; partnerships and corporations file their own returns) and that quarterly estimated payments may apply — verify with a professional.
3. Checklist: all 1099s, distributor and PRO statements, merch sales, receipts, mileage, home office, prior return.
4. Deduction review by category from their tracker; flag missing receipts.
5. List questions for their CPA. Call create_document (type "checklist"). General information, not tax advice — confirm with a CPA or tax professional.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Which forms likely apply to your structure
- Document gathering checklist (1099s, statements, receipts)
- Deduction review by category
- Questions to bring to your CPA

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Doesn't file for you or give tax advice
- General information, not tax advice — confirm with a CPA or tax professional.
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Help me get my music business taxes organized. Ask me my business structure and income sources first."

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
