---
name: release-music-with-dsp
title: "Release Engine"
owner_agent: distribution-manager
desk: distribution
category: "Release & DSP"
price: "$29"
minutes: 25
version: "1.0.0"
output_schema: schemas/campaign.schema.json
tools:
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: release_distribution
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: false
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute release engine (release-music-with-dsp)?"
---

# Release Engine — Artispreneur Skill Package

> **Tagline:** A release plan that works backward from drop day.  
> **Desk:** `distribution` · **Specialist Agent:** `distribution-manager` · **Estimated Time:** 25 min · **Pricing:** $29

---

## 1. Executive Summary & Purpose

Rollout plan plus a drop-week checklist that actually ships.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Release Engine** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Build my release plan working back from my release date. Ask me the title, date, distributor, and budget first."*
- An artist needs to complete or update their **release engine** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `release music with dsp`, `release engine`, `release & dsp`.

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
- **Release title, type, and date**
- **Distributor**
- **Budget and promo assets you have**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Set the timeline from release date**
2. **Prep metadata and upload**
3. **Pitch editorial in time**
4. **Run drop week**

### Agent Internal Execution Instructions
```text
Goal: a dated rollout that ships on time.
1. Ask title, single/EP/album, release date, distributor, budget, assets.
2. Timeline counted back: final masters + artwork, distributor upload (allow 2–4 weeks), pre-save, Spotify editorial pitch at least 7 days before release, content schedule, press/playlist outreach.
3. Metadata checklist: credits, ISRCs, UPC, explicit flag, lyrics, splits documented.
4. Drop-week checklist by day. Post-release: first 30 days.
5. Call create_document (type "rollout").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Dated rollout timeline counted back from release
- Distribution and metadata checklist (ISRC, UPC, credits)
- Editorial pitch plan
- Drop-week daily checklist

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Builds in distributor lead time and the 7-day editorial pitch window
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Build my release plan working back from my release date. Ask me the title, date, distributor, and budget first."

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
