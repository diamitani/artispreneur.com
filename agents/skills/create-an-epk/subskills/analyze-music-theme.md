---
name: analyze-music-theme
title: "Analyze Music Theme"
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

# Analyze Music Theme

**Purpose:** Analyze audio and metadata to generate description of theme/style

**Trigger:** Music files or streaming links available

**Inputs:** ['Music links or files', 'Artist-provided theme description']

**Procedure:**
1. Extract audio features: tempo, key, energy, valence, danceability, acousticness
2. Analyze genre tags and artist influences from metadata
3. Combine with artist-provided theme/style description
4. Generate theme statement for EPK bio sections
5. Output theme/style analysis with supporting data

**Output:** music-theme.json with theme description, style tags, audio features

**Guardrails:** Base analysis on actual metadata. Never fabricate artistic descriptions.