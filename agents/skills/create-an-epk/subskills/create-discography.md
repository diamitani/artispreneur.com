---
name: create-discography
title: "Create Discography"
owner_agent: epk-builder
desk: press
category: "Studio"
price: "$0"
minutes: 10
version: "1.0.0"
output_schema: schemas/project.schema.json
tools:
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: epk_builder
  intent_confidence_threshold: 0.80
  needs_sandbox: true
  has_unverified_claims: false
  requires_pro: false
---

# Create Discography

**Purpose:** Finalize the artist's catalogue into a clean, presentation-ready discography

**Trigger:** discography-raw.json exists

**Inputs:** ['discography-raw.json']

**Procedure:**
1. Sort all resolved releases chronologically (newest first)
2. Drop unresolved entries into separate 'additional releases' list
3. Normalize final catalogue schema: title, type, release date, platform links, featured artists, cover art
4. Generate discography.csv and discography.md table
5. Compute catalogue stats: total releases, years active, most recent release

**Output:** discography.csv, discography.md, discography-stats.json

**Guardrails:** Never include unresolved entries in primary catalogue. Never estimate release dates.