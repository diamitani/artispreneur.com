---
schema: artispreneur.skill/v1
id: calculate-engagement-score
name: Calculate Engagement Score
maturity: playbook
deliverable: Return `{job_id, skill, status, artifacts, provenance, warnings, metrics}`. `status` is one of `completed`, `completed_with_warnings`, `needs_review`, or `blocked`.
source: agents/agents/epk-builder/skills/calculate-engagement-score/SKILL.md
---

# Calculate Engagement Score

## Purpose
Compute transparent per-platform engagement metrics and a confidence-weighted overall signal, with clear caveats.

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
Return `{job_id, skill, status, artifacts, provenance, warnings, metrics}`. `status` is one of `completed`, `completed_with_warnings`, `needs_review`, or `blocked`.

## Guardrails
No publishing, deployment, outbound communication, secret handling, or claims unsupported by supplied/authorized sources. Respect platform terms, rate limits, copyright, and privacy settings.
