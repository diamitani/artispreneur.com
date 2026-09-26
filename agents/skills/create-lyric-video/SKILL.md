---
name: create-lyric-video
title: "Lyric Video"
owner_agent: content-producer
desk: content
category: "Content & marketing"
price: "$19"
minutes: 15
version: "1.0.0"
output_schema: schemas/campaign.schema.json
tools:
  - create_video
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: content_creation
  intent_confidence_threshold: 0.80
  needs_sandbox: true
  has_unverified_claims: false
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute lyric video (create-lyric-video)?"
---

# Lyric Video — Artispreneur Skill Package

> **Tagline:** A kinetic lyric video, rendered to MP4 — no editor needed.  
> **Desk:** `content` · **Specialist Agent:** `content-producer` · **Estimated Time:** 15 min · **Pricing:** $19

---

## 1. Executive Summary & Purpose

A lyric video for your next release.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Lyric Video** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Make a lyric video for my hook. Ask me for the lyrics, my artist name, the format, and the vibe first."*
- An artist needs to complete or update their **lyric video** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `create lyric video`, `lyric video`, `content & marketing`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `content_creation`.
- **Claim Verification:** `Bypassed` — detects numeric streaming statistics, chart awards, or press quotes requiring factual sourcing.
- **Compute Sandbox:** `Required (video/media compilation)`.
- **Pro Entitlement:** `Standard one-time or subscription access`.

### B. Vercel AI Gateway Streaming Model Execution
Once validated, execution routes through the Vercel AI Gateway (`AI_GATEWAY_API_KEY`):
- **Model:** `openai/gpt-4o-mini` (or configured `AI_MODEL`).
- **Streaming & Tools:** Dispatches tool calls (`create_video, create_document`) to generate structured deliverables directly into the artist's Library.
- **Fail-Safe Contract:** If the AI Gateway is temporarily unreachable, execution degrades gracefully to deterministic heuristic playbooks.

---

## 4. Required Artist Inputs

Before drafting or finalizing, interview the artist for the following details:
- **The lyrics for the section you want (hook or verse)**
- **Artist name and release date**
- **Format and vibe**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Pick the section**
2. **Break lyrics into timed lines**
3. **Build the video**
4. **Render the MP4**

### Agent Internal Execution Instructions
```text
Goal: a short kinetic lyric video.
1. Ask for the exact lyric section (hook/verse), artist name, release date, format (portrait default), vibe.
2. Split lyrics into lines of 2–7 words; time each 1.5–4s to match delivery (ask for rough timings if they have them).
3. Call create_video: title, format, style matching the vibe, artist, scenes = lyric lines, cta like "Out now" only if they gave a date.
4. Tell them to open it in the Library to render the MP4.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Lyric video (HyperFrames) previewed in chat
- MP4 render in the cloud or on your computer
- Vertical, square, or landscape

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Uses your exact lyrics
- Short-form sections (6–40 seconds) for social
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Make a lyric video for my hook. Ask me for the lyrics, my artist name, the format, and the vibe first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "content_creation",
  "departmentConfidence": 0.96,
  "hasUnverifiedClaims": false,
  "needsSandbox": true,
  "requiresPro": false
}
```

### Step 2: Agent Response (via Vercel AI Gateway)
The agent opens with an encouraging, professional tone, asks the necessary clarifying questions from **Section 4**, verifies prerequisites, and guides the artist through the structured steps.

### Step 3: Tool Invocation & Delivery
The agent executes the required tool call (e.g. `create_document`), linking the finished deliverable to the artist's workspace Library.

---
*Artispreneur Skill Specification · Version 1.0.0 · Art Means Business.*
