---
name: analyze-social-media-engagement
title: "Engagement Audit"
owner_agent: pr-manager
desk: content
category: "Content & marketing"
price: "$19"
minutes: 15
version: "1.0.0"
output_schema: schemas/agent-output.schema.json
tools:
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: promotion_pr
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: true
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute engagement audit (analyze-social-media-engagement)?"
---

# Engagement Audit — Artispreneur Skill Package

> **Tagline:** See what's working, what's not, and what to post next.  
> **Desk:** `content` · **Specialist Agent:** `pr-manager` · **Estimated Time:** 15 min · **Pricing:** $19

---

## 1. Executive Summary & Purpose

See what's working and what to fix.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Engagement Audit** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Audit my social media engagement. I'll paste my recent post numbers — ask me which platforms and goals first."*
- An artist needs to complete or update their **engagement audit** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `analyze social media engagement`, `engagement audit`, `content & marketing`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `promotion_pr`.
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
- **Your insights numbers (paste them) for recent posts**
- **Goals (followers, streams, ticket sales)**
- **Posting frequency**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Collect your numbers**
2. **Compare formats and topics**
3. **Find patterns**
4. **Recommend changes**

### Agent Internal Execution Instructions
```text
Goal: an honest audit with next steps.
1. Ask platforms, goals, and to paste recent post stats (reach, likes, comments, shares, saves, follows).
2. Compute engagement rate per post; group by format, topic, time.
3. Top 3 / bottom 3 with likely reasons. Clearly separate their data from general guidance.
4. Five specific changes for next month and what metric to watch.
5. Call create_document (type "doc").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Engagement audit by platform and format
- Top and bottom posts with reasons
- Five concrete changes for next month

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Only analyzes numbers you provide — never invents benchmarks as your data
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Audit my social media engagement. I'll paste my recent post numbers — ask me which platforms and goals first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "promotion_pr",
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
