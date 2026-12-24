---
schema: artispreneur.skill/v1
id: transcribe-lyrics
name: Transcribe Lyrics
maturity: needs-tools
blocked_by: an audio transcription tool
deliverable: "Upon completion, this skill compiles and saves the following items into the user's Library:"
source: agents/skills/transcribe-lyrics/SKILL.md
specialist: content-producer
---

# Lyric Transcriber — Artispreneur Skill Package

> **Tagline:** Clean, formatted lyrics ready for DSPs, videos, and liner notes.  
> **Desk:** `content` · **Specialist Agent:** `content-producer` · **Estimated Time:** 10 min · **Pricing:** $9

---

## 1. Executive Summary & Purpose

Accurate lyric transcription from your audio.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Lyric Transcriber** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Format my lyrics for streaming and a lyric video. I'll paste them — ask me about the song structure first."*
- An artist needs to complete or update their **lyric transcriber** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `transcribe lyrics`, `lyric transcriber`, `catalogue`.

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
- **Your rough lyrics or a transcript**
- **Song structure (verses, hooks)**
- **Explicit content flags**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Take your draft**
2. **Correct and format sections**
3. **Apply DSP formatting rules**
4. **Add timing cues**

### Agent Internal Execution Instructions
```text
Goal: DSP-ready lyrics.
1. Ask them to paste lyrics/transcript. Audio is transcribed by the Catalogue deep scan (Run deep scan on the track); a transcription is a draft the artist checks.
2. Format: section labels, line breaks per sung phrase, consistent capitalization, no extra punctuation, repeated sections written out.
3. Flag explicit content and unclear words for the artist to confirm — never guess lyrics.
4. Add approximate timing cues per line if they give timestamps.
5. Call create_document (type "doc"). Offer create-lyric-video next.
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Formatted lyric sheet with sections
- DSP lyric-guideline pass
- Timing cues for lyric videos

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Audio is transcribed by the Catalogue deep scan (speech-to-text on the artist's own recording, saved as a draft on the track and in Files); this skill formats and corrects lyrics
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Format my lyrics for streaming and a lyric video. I'll paste them — ask me about the song structure first."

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
