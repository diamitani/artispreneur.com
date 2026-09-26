---
name: extract-metadata-from-track
title: "Metadata Extractor"
owner_agent: distribution-manager
desk: distribution
category: "Catalogue"
price: "$9"
minutes: 10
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
  system_one_prompt: "Does the user prompt intend to execute metadata extractor (extract-metadata-from-track)?"
---

# Metadata Extractor — Artispreneur Skill Package

> **Tagline:** Clean, complete metadata for every track in your catalog.  
> **Desk:** `distribution` · **Specialist Agent:** `distribution-manager` · **Estimated Time:** 10 min · **Pricing:** $9

---

## 1. Executive Summary & Purpose

Pull clean metadata from any track.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Metadata Extractor** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Clean up my track metadata. I'll paste the tags or my distributor export — ask me what you need first."*
- An artist needs to complete or update their **metadata extractor** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `extract metadata from track`, `metadata extractor`, `catalogue`.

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
- **Track tags or a distributor export (paste them)**
- **Credits and splits**
- **Release details**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Collect raw metadata**
2. **Normalize and dedupe**
3. **Flag gaps**
4. **Deliver a clean sheet**

### Agent Internal Execution Instructions
```text
Goal: complete, consistent metadata.
1. Ask the artist to paste file tags, a distributor export, or type the details. Be clear audio isn't analyzed in this version.
2. Normalize: title casing, featured artist format, credits (writers, producers, performers), ISRC, UPC, genre, explicit flag, release date, language.
3. Flag missing/conflicting fields and how to fix each.
4. Call create_document with a metadata table (type "doc").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Normalized metadata sheet (title, artists, credits, ISRC, UPC, genre, explicit)
- Missing-field report
- Distributor-ready formatting

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Reads the tags and text you provide — audio analysis (BPM, key) is coming soon
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Clean up my track metadata. I'll paste the tags or my distributor export — ask me what you need first."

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
