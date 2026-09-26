---
name: add-music-to-collaborative-playlist
title: "Playlist Pitching"
owner_agent: pr-manager
desk: booking
category: "Outreach"
price: "$15"
minutes: 15
version: "1.0.0"
output_schema: schemas/outreach.schema.json
tools:
  - search_directory
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: booking_touring
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: false
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute playlist pitching (add-music-to-collaborative-playlist)?"
---

# Playlist Pitching — Artispreneur Skill Package

> **Tagline:** Real playlist curators, honest pitches, no pay-for-play.  
> **Desk:** `booking` · **Specialist Agent:** `pr-manager` · **Estimated Time:** 15 min · **Pricing:** $15

---

## 1. Executive Summary & Purpose

Get your music onto collaborative playlists.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Playlist Pitching** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Help me pitch my song to playlists. Ask me the genre, mood, and release date, then search the directory for curators."*
- An artist needs to complete or update their **playlist pitching** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `add music to collaborative playlist`, `playlist pitching`, `outreach`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `booking_touring`.
- **Claim Verification:** `Bypassed` — detects numeric streaming statistics, chart awards, or press quotes requiring factual sourcing.
- **Compute Sandbox:** `Not required`.
- **Pro Entitlement:** `Standard one-time or subscription access`.

### B. Vercel AI Gateway Streaming Model Execution
Once validated, execution routes through the Vercel AI Gateway (`AI_GATEWAY_API_KEY`):
- **Model:** `openai/gpt-4o-mini` (or configured `AI_MODEL`).
- **Streaming & Tools:** Dispatches tool calls (`search_directory, create_document`) to generate structured deliverables directly into the artist's Library.
- **Fail-Safe Contract:** If the AI Gateway is temporarily unreachable, execution degrades gracefully to deterministic heuristic playbooks.

---

## 4. Required Artist Inputs

Before drafting or finalizing, interview the artist for the following details:
- **The track, genre, and mood**
- **Release date and links**
- **Comparable artists**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Search the directory for fitting curators**
2. **Qualify each target**
3. **Write the pitches**
4. **Track responses**

### Agent Internal Execution Instructions
```text
Goal: a qualified curator list and pitches.
1. Ask genre, mood, comparables, release date, link.
2. search_directory for playlist curators in the genre; name only returned results.
3. Qualify: fit, activity, submission method. Warn against paid placements/bot playlists (DSP terms risk).
4. Short personalized pitch templates + follow-up cadence + tracking table.
5. Call create_document (type "target_list").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Target list of curators from the live directory
- Pitch messages per curator type
- Follow-up and tracking sheet

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Only real curators from the directory
- Steers you away from pay-for-play and bot playlists
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Help me pitch my song to playlists. Ask me the genre, mood, and release date, then search the directory for curators."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "booking_touring",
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
