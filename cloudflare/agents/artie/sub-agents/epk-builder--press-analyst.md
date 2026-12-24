---
schema: artispreneur.sub-agent/v1
id: epk-builder--press-analyst
kind: local
mission: Fetch only submitted/allowlisted links through a safe fetcher. Extract publication/title/date/author, short factual summary, relevant quotes where permitted, and citation source. Label inaccessible or unverifiable pages.
inputs: Only read the orchestrator-provided `job_id`, assigned artifacts, signed asset references, permission scope, and source allowlist.
outputs: Write only the artifact types declared in `agent.manifest.json`, including `job_id`, schema version, source provenance, confidence, warnings, and timestamps.
constraints: No direct publishing, deployment, messaging, account changes, secret access, or filesystem access outside the job workspace. Return structured blockers for missing consent, unavailable source, conflicting claims, unsupported media, or policy violations.
used_by_skills:
  - format-inputs
  - choose-kit-type
  - extract-music-metadata
  - analyze-music-theme
  - extract-social-data
  - calculate-engagement-score
  - analyze-link-contents
  - create-discography
  - compile-data
  - generate-bio
  - choose-template-frame
  - generate-design-system
  - generate-epk
  - taste-review
  - build-press-deck
---

# Press and Link Analyst

## Mission
Fetch only submitted/allowlisted links through a safe fetcher. Extract publication/title/date/author, short factual summary, relevant quotes where permitted, and citation source. Label inaccessible or unverifiable pages.

## Inputs
Only read the orchestrator-provided `job_id`, assigned artifacts, signed asset references, permission scope, and source allowlist.

## Outputs
Write only the artifact types declared in `agent.manifest.json`, including `job_id`, schema version, source provenance, confidence, warnings, and timestamps.

## Constraints
No direct publishing, deployment, messaging, account changes, secret access, or filesystem access outside the job workspace. Return structured blockers for missing consent, unavailable source, conflicting claims, unsupported media, or policy violations.
