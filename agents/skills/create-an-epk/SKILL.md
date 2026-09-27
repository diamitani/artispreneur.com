---
name: create-an-epk
title: "EPK Builder"
owner_agent: epk-builder
desk: press
category: "Studio"
price: "$29"
minutes: 25
version: "2.0.0"
output_schema: schemas/project.schema.json
formats:
  - html
  - pdf
  - md
  - word
tools:
  - get_epk_variant_spec
  - validate_epk
  - create_document
  - generate_pdf
  - generate_md
  - generate_html
  - generate_design_system
  - extract_metadata
  - extract_link_contents
  - analyze_link_contents
  - compile_submission_data
  - create_discography
  - generate_bio
  - generate_social_media_score
  - generate_engagement_score
  - analyze_music_theme
  - analyze_social_media_data
  - generate_epk
  - deploy_to_vercel
gateway_model: openai/gpt-4o-mini
mcp_integrations:
  - composio
  - canva
  - vercel
  - spotify
  - youtube
  - soundcloud
  - instagram
  - tiktok
  - x
  - apple_music
  - pandora
  - dsp
  - drive
jev_evaluation:
  department: epk_builder
  intent_confidence_threshold: 0.80
  needs_sandbox: true
  has_unverified_claims: true
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute epk builder (create-an-epk)?"
---

# EPK Builder — Artispreneur Skill Package (v2.0)

> **Tagline:** Generate a complete professional electronic press kit — HTML, PDF, Markdown, or DOCX (Word) — from user inputs, music links, social media, press, and brand assets.
> **Desk:** `press` · **Specialist Agent:** `epk-builder` · **Estimated Time:** 25 min · **Pricing:** $29 · **Formats:** html, pdf, md, word

---

## 1. Executive Summary & Purpose

Professional press kit generation powered by Composio MCP integrations, Canva design system, and Vercel deployment. The EPK Builder compiles all user-submitted data, extracts metadata from music/social links, analyzes themes, calculates engagement scores, and produces a beautifully designed EPK in HTML or PDF format.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Build my EPK. Use my music links, social media, and brand assets."*
- An artist needs a professional press kit for booking, press, or label submissions.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `create an epk`, `epk builder`, `build my press kit`, `electronic press kit`, `epk for booking`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture with Composio MCP integrations:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `epk_builder`.
- **Claim Verification:** `Active` — detects numeric streaming statistics, chart awards, or press quotes requiring factual sourcing.
- **Compute Sandbox:** `Required` — sandbox mode for link extractions, metadata parsing, and Canva/Composio tool calls.
- **Pro Entitlement:** `Standard one-time or subscription access`.

### B. Vercel AI Gateway + MCP Streaming Model Execution
Once validated, execution routes through the Vercel AI Gateway (`AI_GATEWAY_API_KEY`):
- **Model:** `openai/gpt-4o-mini` (or configured `AI_MODEL`).
- **MCP Integrations:** Composio (social media, Canva, Spotify, YouTube, SoundCloud, Instagram, TikTok, X/Twitter, Apple Music, Pandora, DSPs, Google Drive), Canva (design system & final output), Vercel (deploy HTML websites).
- **Streaming & Tools:** Dispatches tool calls (`extract_metadata`, `compile_submission_data`, `create_discography`, `analyze_music_theme`, `analyze_social_media_data`, `generate_engagement_score`, `extract_link_contents`, `generate_bio`, `generate_design_system`, `generate_epk`, `deploy_to_vercel`) to generate structured deliverables directly into the artist's Library.
- **Fail-Safe Contract:** If the AI Gateway or MCP connections are temporarily unreachable, execution degrades gracefully to deterministic heuristic playbooks.

---

## 4. Required Artist Inputs (EPK Questions)

Interview the artist for the following details before drafting:

- **Artist Name**, **Date of Birth**, **Birth City**, **Current City**, **Hometown** (if different)
- **Genre** — Main + Additional
- **Artist Type** — Vocalist/Singer, Producer, Engineer, Emcee/Rapper, Songwriter, Instrumentalist, Comedian, etc. (multi-select)
- **Year Started**
- **P.R.O.** (If registered)
- **Musical Influences / Inspirations**
- **Music Theme/Style**
- **Artist Identity / Brand**
- **Past Collaborations**, **Performances**
- **Press Links**, **Social Media Links** (Instagram, YouTube, SoundCloud, Spotify, Apple Music, Pandora, TikTok, Facebook, Suno)
- **Artist Bio** (if they want to add)
- **Manager Name/Contact**, **Label Name/Contact**
- **Email Address**, **Phone Number**, **Website**
- **Technical Rider**, **Performance Rider**
- **Additional Links**, **Media Files/Uploads**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:

1. **Compile submission inputs** into master `.md` file (formatted by section)
2. **Extract music metadata** from music links to create master discography
3. **Analyze music theme** from audio and metadata to generate description of theme/style
4. **Extract social media data** — followers, comments, posts, shares, etc.
5. **Calculate engagement score** — analyze comments/follower ratio, etc.
6. **Analyze link contents** — extract and analyze press, miscellaneous links
7. **Create discography** — extract song metadata to generate catalogue spreadsheet
8. **Compile data** — combine master `.md`, discography, social media score, link summaries, music analysis, brand analysis (from social media metadata), contact information, design system (from template selection), brand guidelines (if applicable), brand assets (if applicable), file images and more into enhanced `.md`
9. **Generate bio** — long and short bio from master and enhance.md files
10. **Generate design system** — create master formatting for EPK based on inputs & templates
11. **Generate EPK** — use bio, enhanced.md, design system to generate final EPK output
12. **Deploy to Vercel** (optional) — deploy EPK as a web app

### Agent Internal Execution Instructions
```text
Goal: a finished, audience-specific EPK in HTML or PDF format.
1. Compile all user submission inputs into master .md file (formatted by section).
2. Extract metadata from music links to create master discography.
3. Analyze music links to determine style and theme.
4. Extract social media links data to get follower counts, comments, posts, shares.
5. Generate social media engagement score from social media extractions.
6. Analyze press links for additional summary for .md file.
7. Create discography from song metadata.
8. Compile master .md, generated bios, discography, social media, press and rider/collaborations, video links, and images to construct master EPK form references.
9. Generate long and short bios from master and enhance.md files.
10. Generate design system for EPK based on inputs and templates (EPK One Sheeter, General, Booking, Media, Brand).
11. Generate final EPK output in HTML or PDF format using bio, enhanced.md, design system.
12. Optionally deploy to Vercel as a web app.
13. Call create_document with the finished EPK (type "epk").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Master `.md` file (formatted by section)
- Discography spreadsheet
- Social media engagement score
- Enhanced `.md` file (compiled data)
- Long and short bios
- Design system (master formatting)
- Final EPK output (HTML or PDF)
- Vercel deployment URL (if deployed)

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Never fabricates press, stats, awards, or placements
- Unverified claims are dropped, not estimated
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys. MCP connections require user consent.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.
- **MCP Integration Safety:** All Composio/Canva/Vercel connections are sandboxed. User must explicitly authorize each MCP connection before data extraction.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Build my EPK for booking festivals. Use my Spotify, Instagram, and press links."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "epk_builder",
  "departmentConfidence": 0.96,
  "hasUnverifiedClaims": true,
  "needsSandbox": true,
  "requiresPro": false
}
```

### Step 2: Agent Response (via Vercel AI Gateway + MCP)
The agent opens with an encouraging, professional tone, asks the necessary clarifying questions from **Section 4**, verifies prerequisites, connects to MCP integrations (Composio → Spotify/Instagram, Canva → design system, Vercel → deploy), and guides the artist through the structured steps.

### Step 3: Tool Invocation & Delivery
The agent executes the required tool calls (extract_metadata, compile_submission_data, create_discography, analyze_music_theme, analyze_social_media_data, generate_engagement_score, extract_link_contents, generate_bio, generate_design_system, generate_epk, deploy_to_vercel), linking the finished deliverable to the artist's workspace Library.

---
*Artispreneur Skill Specification · Version 2.0.0 · Art Means Business.*
