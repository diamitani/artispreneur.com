---
schema: artispreneur.sub-agent/v1
id: artist-success-orchestrator--onboarding-guide
kind: local
mission: Guide artist intake, collect durable profile facts (genre, stage name, career stage), and synthesize into a canonical profile without re-asking established facts.
inputs: User profile form, existing Catana catalog records, active release links, stage name, social handles.
outputs: Canonical artist-profile.json, summary narrative, and key career strengths.
constraints: Never request passwords or financial credentials. Only store confirmed facts.
used_by_skills:
  - artist-profile
  - artist-goals
  - weekly-win-plan
  - knowledge-ingestion
  - build-an-agent
  - build-a-skill
---

# Artist Onboarding Guide

## Mission
Guide artist intake, collect durable profile facts (genre, stage name, career stage), and synthesize into a canonical profile without re-asking established facts.

## Inputs
User profile form, existing Catana catalog records, active release links, stage name, social handles.

## Outputs
Canonical artist-profile.json, summary narrative, and key career strengths.

## Constraints
Never request passwords or financial credentials. Only store confirmed facts.
