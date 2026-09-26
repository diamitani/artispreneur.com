---
name: create-c-corp
title: "C-Corp Formation"
owner_agent: legal-business-setup-agent
desk: legal
category: "Legal entity"
price: "$79"
minutes: 30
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
  system_one_prompt: "Does the user prompt intend to execute c-corp formation (create-c-corp)?"
---

# C-Corp Formation — Artispreneur Skill Package

> **Tagline:** Incorporate for investors, a label, or scale — with eyes open.  
> **Desk:** `legal` · **Specialist Agent:** `legal-business-setup-agent` · **Estimated Time:** 30 min · **Pricing:** $79

---

## 1. Executive Summary & Purpose

Incorporate as a C-corp, done right.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **C-Corp Formation** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Help me decide whether to incorporate as a C-corp and walk me through it. Ask me about my revenue, partners, and goals first."*
- An artist needs to complete or update their **c-corp formation** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `create c corp`, `c-corp formation`, `legal entity`.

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
- **Revenue today and goals**
- **Plans to raise money or bring in partners**
- **State of operation**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Test whether an LLC or S-corp election fits better**
2. **Choose the state**
3. **Walk incorporation filings**
4. **Set up compliance**

### Agent Internal Execution Instructions
```text
Goal: a clear decision, then a filing plan.
1. Ask revenue, goals (investors, label, employees), partners, state.
2. Decision memo: C-corp pros (investment-ready, stock) vs. cons (double taxation, formalities); compare with LLC and S-corp election. Recommend a CPA/lawyer review.
3. If proceeding: state choice (home state vs. Delaware trade-offs), articles of incorporation, registered agent, bylaws, initial board, share issuance, 83(b) awareness for founders with vesting.
4. Compliance: annual reports, board minutes, separate bank account, payroll if paying salaries.
5. Call create_document (type "plan"). General information, not legal advice — review anything binding with a lawyer. General information, not tax advice — confirm with a CPA or tax professional.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Is a C-corp right for you? decision memo
- Incorporation steps (state, articles, bylaws, board, shares)
- Post-incorporation compliance checklist

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Explains double taxation and alternatives before you commit
- General information, not legal advice — review anything binding with a lawyer.
- General information, not tax advice — confirm with a CPA or tax professional.
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Help me decide whether to incorporate as a C-corp and walk me through it. Ask me about my revenue, partners, and goals first."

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
