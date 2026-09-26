---
name: write-music-video-treatment
title: "Video Treatment"
owner_agent: content-producer
desk: content
category: "Content & marketing"
price: "$25"
minutes: 20
version: "1.0.0"
output_schema: schemas/campaign.schema.json
tools:
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: content_creation
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: false
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute video treatment (write-music-video-treatment)?"
---

# Video Treatment — Artispreneur Skill Package

> **Tagline:** A shoot-ready treatment a director or friend-with-a-camera can run with.  
> **Desk:** `content` · **Specialist Agent:** `content-producer` · **Estimated Time:** 20 min · **Pricing:** $25

---

## 1. Executive Summary & Purpose

A shoot-ready treatment for your music video.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Video Treatment** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Write a music video treatment for my song. Ask me what the song is about, my budget, and references first."*
- An artist needs to complete or update their **video treatment** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `write music video treatment`, `video treatment`, `content & marketing`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `content_creation`.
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
- **The song and what it's about**
- **Budget range**
- **References and constraints**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Find the concept**
2. **Break it into scenes**
3. **Plan the shoot**
4. **Deliver the treatment**

### Agent Internal Execution Instructions
```text
Goal: a treatment someone can shoot.
1. Ask song meaning, mood, budget, references, locations available, constraints.
2. Concept + one-line logline + visual style.
3. Scene breakdown mapped to song sections: shots, action, lighting, performance vs. narrative.
4. Production: locations, props, wardrobe, cast/extras, shot list, schedule, budget tier.
5. Call create_document (type "video_concept"). Offer a teaser via create-lyric-video.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Concept and logline
- Scene-by-scene breakdown with shots
- Locations, props, wardrobe, and cast
- Budget tier and schedule

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Scaled to your real budget
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Write a music video treatment for my song. Ask me what the song is about, my budget, and references first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "content_creation",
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
