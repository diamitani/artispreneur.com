---
name: format-inputs
title: "Format EPK Inputs"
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

# Format EPK Inputs

**Purpose:** Compile submission inputs into master .md file (formatted by section)

**Trigger:** Artist provides raw inputs via intake form or manual entry

**Inputs:** ['Raw artist data (name, genre, links, social, bio, contact info, etc.)']

**Procedure:**
1. Map raw inputs to EPK intake questions field structure
2. Organize into master .md sections: Identity, Genre, Career, Press, Social, Contact, Riders
3. Mark any missing required fields with [MISSING: field_name] markers
4. Preserve PII only if explicitly opted-in
5. Output master.md with consistent formatting

**Output:** master.md - structured Markdown file ready for metadata extraction

**Guardrails:** Preserve original artist voice. Never fabricate values. Use [MISSING] markers for incomplete fields.