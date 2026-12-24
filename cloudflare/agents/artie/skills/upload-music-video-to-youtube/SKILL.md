---
schema: artispreneur.skill/v1
id: upload-music-video-to-youtube
name: Upload Music Video To Youtube
maturity: needs-tools
blocked_by: a YouTube upload integration
deliverable: "Upon completion, this skill compiles and saves the following items into the user's Library:"
source: agents/skills/upload-music-video-to-youtube/SKILL.md
specialist: content-producer
---

# YouTube Upload — Artispreneur Skill Package

> **Tagline:** Your video live on YouTube with everything optimized.  
> **Desk:** `content` · **Specialist Agent:** `content-producer` · **Estimated Time:** 10 min · **Pricing:** $12

---

## 1. Executive Summary & Purpose

Your video live on YouTube, optimized.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **YouTube Upload** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Get my music video ready for YouTube: title, description, tags, thumbnail brief, and a premiere plan. Ask me about the video first."*
- An artist needs to complete or update their **youtube upload** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `upload music video to youtube`, `youtube upload`, `content & marketing`.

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
- **Video details and release date**
- **Links (streaming, merch, socials)**
- **Credits**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Write the metadata**
2. **Plan thumbnail and end screens**
3. **Set premiere and settings**
4. **Upload checklist**

### Agent Internal Execution Instructions
```text
Goal: an upload kit.
1. Ask title, artist, date, credits, links, and whether they have an Official Artist Channel.
2. Title format: "Artist - Song (Official Music Video)". Description: hook line, links, credits, lyrics (if cleared), hashtags (≤3).
3. Chapters, end screens, cards, playlist placement, premiere settings, captions.
4. Thumbnail brief (face, text ≤4 words, contrast).
5. Call create_document (type "checklist").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Title, description, and tags
- Chapters and end-screen plan
- Thumbnail brief
- Premiere and Official Artist Channel checklist

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- You publish from your own channel
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Get my music video ready for YouTube: title, description, tags, thumbnail brief, and a premiere plan. Ask me about the video first."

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


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
