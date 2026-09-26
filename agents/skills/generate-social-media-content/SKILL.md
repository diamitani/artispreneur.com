---
name: generate-social-media-content
title: "Social Content Pack"
owner_agent: content-producer
desk: content
category: "Content & marketing"
price: "$15"
minutes: 10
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
  system_one_prompt: "Does the user prompt intend to execute social content pack (generate-social-media-content)?"
---

# Social Content Pack — Artispreneur Skill Package

> **Tagline:** Platform-native posts in your voice, ready to publish.  
> **Desk:** `content` · **Specialist Agent:** `content-producer` · **Estimated Time:** 10 min · **Pricing:** $15

---

## 1. Executive Summary & Purpose

Posts written in your voice, ready to publish.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Social Content Pack** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Write social posts for my release, tailored to each platform. Ask me what I'm promoting, the date, and my platforms first."*
- An artist needs to complete or update their **social content pack** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `generate social media content`, `social content pack`, `content & marketing`.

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
- **What you're promoting and when**
- **Your voice (examples help)**
- **Platforms**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Learn your voice**
2. **Write per-platform posts**
3. **Add hooks and CTAs**
4. **Deliver a caption set**

### Agent Internal Execution Instructions
```text
Goal: ready-to-post, platform-native content.
1. Ask what's being promoted, date, platforms, and voice examples.
2. Per platform: hook in the first line, correct length, format notes (on-screen text for TikTok/Reels), CTA.
3. 3–5 hashtags where the platform uses them.
4. Call create_document (type "captions"). Offer create-lyric-video or a promo video next.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Posts tailored per platform (IG, TikTok, X, Threads, YouTube Shorts)
- Hooks and captions
- Hashtag and CTA suggestions

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- No invented stats, quotes, or collaborators
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Write social posts for my release, tailored to each platform. Ask me what I'm promoting, the date, and my platforms first."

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
