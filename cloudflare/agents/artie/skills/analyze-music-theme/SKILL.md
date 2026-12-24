---
schema: artispreneur.skill/v1
id: analyze-music-theme
name: Analyze Music Theme
maturity: playbook
deliverable: Return `{job_id, skill, status, artifacts, provenance, warnings, metrics}`. `status` is one of `completed`, `completed_with_warnings`, `needs_review`, or `blocked`.
source: agents/agents/epk-builder/skills/analyze-music-theme/SKILL.md
specialist: epk-builder
---

# Analyze Music Theme

## Purpose
Describe music style and thematic signals from authorized audio, supplied notes, and verified metadata; clearly separate facts from creative interpretation.

## Trigger
Use when the Artispreneur EPK workflow reaches this production stage or a harness explicitly invokes this capability.

## Inputs
`job_id`, canonical artifact references, permission/consent context, and an artifact output location. Inputs must pass their JSON schemas before execution.

## Procedure
1. Validate scope, consent, input freshness, and source allowlist.
2. Perform only the task named by this skill.
3. Preserve source URL/provider, retrieval timestamp, confidence, warnings, and visibility on every externally-derived field.
4. Write a versioned structured artifact and a human-readable markdown/CSV counterpart where applicable.
5. Return blockers rather than guessing.

## Output contract
Write the artist-facing draft in Markdown, ready for the artist to review. Do not wrap it in JSON and do not print job ids, statuses, metrics or other metadata: the runtime records those. Use only years, numbers and names that appear in the artist's facts (no copyright year, no placeholder ids). Influences are "for fans of" context, never collaborators. Use sentence-case headings and labels ("Short bio", "Missing", "Next action"), and write dates exactly as the facts give them (write "Nov 2025", not "In November"). End with a short **Missing** list (facts that would strengthen the kit) and one next action.

## Guardrails
No publishing, deployment, outbound communication, secret handling, or claims unsupported by supplied/authorized sources. Respect platform terms, rate limits, copyright, and privacy settings.
