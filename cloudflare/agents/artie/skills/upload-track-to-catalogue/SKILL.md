---
schema: artispreneur.skill/v1
id: upload-track-to-catalogue
name: Upload Track To Catalogue
maturity: needs-tools
blocked_by: a catalogue write/upload tool
deliverable: "Upon completion, this skill compiles and saves the following items into the user's Library:"
source: agents/skills/upload-track-to-catalogue/SKILL.md
specialist: distribution-manager
---

# Catalog Upload — Artispreneur Skill Package

> **Tagline:** Every track logged once, reused by every other skill.  
> **Desk:** `distribution` · **Specialist Agent:** `distribution-manager` · **Estimated Time:** 10 min · **Pricing:** $9

---

## 1. Executive Summary & Purpose

Get your track into your catalog, properly tagged.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Catalog Upload** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Add a track to my catalog: metadata, credits, splits, and registration status. Ask me about the track first."*
- An artist needs to complete or update their **catalog upload** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `upload track to catalogue`, `catalog upload`, `catalogue`.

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
- **Track details and credits**
- **Release status**
- **Registration status (PRO, MLC, SoundExchange)**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Collect track details**
2. **Record rights and splits**
3. **Log registration status**
4. **List next actions**

### Agent Internal Execution Instructions
```text
Goal: a complete catalog record other skills can reuse.
1. Ask title, artists, credits, splits, ISRC/UPC, release status/date, and registrations.
2. Build the entry: metadata, rights (master owner, publishing), splits, registration status checklist.
3. List next actions (e.g., register with PRO, claim at The MLC).
4. Call create_document (type "doc").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Catalog entry per track (metadata, credits, splits, status)
- Rights and registration status
- Next actions per track

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Your catalog is private to your account
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Add a track to my catalog: metadata, credits, splits, and registration status. Ask me about the track first."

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


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
