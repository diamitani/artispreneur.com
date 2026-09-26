---
name: extract-music-metadata
title: "Extract Music Metadata"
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

# Extract Music Metadata

**Purpose:** Extract metadata from music links to create master discography

**Trigger:** Music links provided by artist

**Inputs:** ['Music links (Spotify, Apple Music, YouTube, SoundCloud)']

**Procedure:**
1. Fetch metadata from Spotify, Apple Music, YouTube, SoundCloud links using Firecrawl
2. Extract ISRC, UPC, title, artist, album, release date, duration, genre tags
3. Build discography structure: title, type (single/EP/album), release date, primary platform links
4. Export to discography.csv and discography.md formats

**Output:** discography.csv, discography.md, discography-stats.json (release count, years active)

**Guardrails:** Never include releases with unresolved metadata. Never guess release dates.