---
name: track-royalties-on-dsps
title: "Royalty Tracker"
owner_agent: finance-manager
desk: finance
category: "Finance"
price: "$25"
minutes: 20
version: "1.0.0"
output_schema: schemas/project.schema.json
tools:
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: release_distribution
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: false
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute royalty tracker (track-royalties-on-dsps)?"
---

# Royalty Tracker — Artispreneur Skill Package

> **Tagline:** Every royalty stream in one tracker, so nothing slips through.  
> **Desk:** `finance` · **Specialist Agent:** `finance-manager` · **Estimated Time:** 20 min · **Pricing:** $25

---

## 1. Executive Summary & Purpose

Track royalties across every streaming platform.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Royalty Tracker** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Help me track all my royalties across streaming. Ask me my distributor, PRO, and what I'm registered with first."*
- An artist needs to complete or update their **royalty tracker** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `track royalties on dsps`, `royalty tracker`, `finance`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `release_distribution`.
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
- **Your distributor and PRO**
- **Whether you're registered with The MLC and SoundExchange**
- **Recent statements (paste totals)**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Map your streams**
2. **Find registration gaps**
3. **Build the tracker**
4. **Set a monthly reconciliation routine**

### Agent Internal Execution Instructions
```text
Goal: a complete royalty map and tracker.
1. Ask distributor, PRO, publisher/admin, MLC and SoundExchange status, and recent statement totals.
2. Map streams: master (distributor), performance (PRO), mechanical (The MLC in the US, or publisher/admin), digital performance of sound recordings (SoundExchange), YouTube Content ID, sync.
3. Gap check: list any stream they're not registered to collect, with the matching skill (register-with-pro, register-tracks-with-pro, claim-tracks-with-pro).
4. Tracker: month, source, platform, gross, fees, net, statement link. Plus a monthly reconciliation checklist.
5. Call create_document (type "budget").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Map of every royalty stream you're owed
- Monthly royalty tracker template
- Gap check: accounts you haven't set up

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Works from statements you provide — no account logins
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Help me track all my royalties across streaming. Ask me my distributor, PRO, and what I'm registered with first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "release_distribution",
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
