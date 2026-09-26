---
name: set-up-dsp
title: "DSP Setup"
owner_agent: distribution-manager
desk: distribution
category: "Release & DSP"
price: "$15"
minutes: 15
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
  system_one_prompt: "Does the user prompt intend to execute dsp setup (set-up-dsp)?"
---

# DSP Setup — Artispreneur Skill Package

> **Tagline:** Claim and polish your artist profiles on every streaming service.  
> **Desk:** `distribution` · **Specialist Agent:** `distribution-manager` · **Estimated Time:** 15 min · **Pricing:** $15

---

## 1. Executive Summary & Purpose

Get your artist profiles live everywhere.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **DSP Setup** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Help me set up my artist profiles on Spotify, Apple Music, Amazon, and YouTube. Ask me my distributor and whether I have music out first."*
- An artist needs to complete or update their **dsp setup** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `set up dsp`, `dsp setup`, `release & dsp`.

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
- **Your distributor**
- **Whether you have a release live**
- **Bio, photos, and links**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Confirm a release is live**
2. **Claim each profile**
3. **Polish bio, images, and links**
4. **Set up pitching access**

### Agent Internal Execution Instructions
```text
Goal: every artist profile claimed and polished.
1. Ask distributor, released music, bio, photos, socials.
2. Explain claiming usually requires a release delivered through a distributor.
3. Steps per platform: Spotify for Artists, Apple Music for Artists, Amazon Music for Artists, YouTube Official Artist Channel (usually via distributor).
4. Profile polish: bio (use create-an-artist-bio), image guidance, links, artist pick.
5. Checklist including editorial pitching access. Call create_document (type "checklist").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Claim steps for Spotify, Apple Music, Amazon Music, YouTube (Official Artist Channel)
- Profile copy and image specs
- Pitching tools checklist

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Claims need at least one release delivered by your distributor
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Help me set up my artist profiles on Spotify, Apple Music, Amazon, and YouTube. Ask me my distributor and whether I have music out first."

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
