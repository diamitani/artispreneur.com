---
name: license-music
title: "Music Licensing Brief"
owner_agent: contracts-agent
desk: legal
category: "Contracts"
price: "$19"
minutes: 15
version: "1.0.0"
output_schema: schemas/outreach.schema.json
tools:
  - create_document
  - search_directory
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: sync_licensing
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: false
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute music licensing brief (license-music)?"
---

# Music Licensing Brief — Artispreneur Skill Package

> **Tagline:** Pitch-ready sync briefs and licensing basics, in plain English.  
> **Desk:** `legal` · **Specialist Agent:** `contracts-agent` · **Estimated Time:** 15 min · **Pricing:** $19

---

## 1. Executive Summary & Purpose

Sync and license brief, ready to send.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Music Licensing Brief** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Help me get my music ready for sync licensing: track one-sheets, the terms I'll see, and a pitch email. Ask me about my catalog and who owns what first."*
- An artist needs to complete or update their **music licensing brief** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `license music`, `music licensing brief`, `contracts`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `sync_licensing`.
- **Claim Verification:** `Bypassed` — detects numeric streaming statistics, chart awards, or press quotes requiring factual sourcing.
- **Compute Sandbox:** `Not required`.
- **Pro Entitlement:** `Standard one-time or subscription access`.

### B. Vercel AI Gateway Streaming Model Execution
Once validated, execution routes through the Vercel AI Gateway (`AI_GATEWAY_API_KEY`):
- **Model:** `openai/gpt-4o-mini` (or configured `AI_MODEL`).
- **Streaming & Tools:** Dispatches tool calls (`create_document, search_directory`) to generate structured deliverables directly into the artist's Library.
- **Fail-Safe Contract:** If the AI Gateway is temporarily unreachable, execution degrades gracefully to deterministic heuristic playbooks.

---

## 4. Required Artist Inputs

Before drafting or finalizing, interview the artist for the following details:
- **Tracks you want to license and who owns the master/publishing**
- **Mood, themes, and comparable artists**
- **Any existing licensing deals**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Confirm you control both sides (or who does)**
2. **Write track one-sheets**
3. **Explain terms you'll be offered**
4. **Write the pitch**

### Agent Internal Execution Instructions
```text
Goal: sync-ready briefs.
1. Ask which tracks, who owns master and publishing, and splits. Flag anything not one-stop clearable.
2. For each track: title, duration, BPM (if known), mood tags, themes, instrumental availability, clearance status.
3. Explain master use vs. sync license, fee ranges depend on use/territory/term (don't quote fixed prices), MFN, and exclusivity.
4. Optionally search_directory for music supervisors/libraries; only name results returned.
5. Write a 120-word pitch email. Call create_document (type "pitch"). General information, not legal advice — review anything binding with a lawyer.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Sync one-sheet per track (mood, tempo, themes, clearances)
- Licensing terms explained (master vs. sync, fees, territory)
- Pitch email template for music supervisors

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Flags any track you can't clear one-stop
- General information, not legal advice — review anything binding with a lawyer.
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Help me get my music ready for sync licensing: track one-sheets, the terms I'll see, and a pitch email. Ask me about my catalog and who owns what first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "sync_licensing",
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
