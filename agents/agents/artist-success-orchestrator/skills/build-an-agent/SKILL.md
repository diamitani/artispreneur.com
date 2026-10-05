---
name: build-an-agent
display_name: Build An Agent
version: 0.1.0
category: executive-orchestration
requires_approval: false
---
# Build An Agent

## Purpose
Execute domain capability for Build An Agent within Artist Success Orchestrator.

## Trigger
Invoked during Artist Success Orchestrator execution or delegated by master orchestrator.

## Inputs
`job_id`, artist profile context, and input parameters conforming to schema.

## Procedure
1. Validate incoming parameters and permissions.
2. Query verified records and domain references.
3. Compute structured outputs and draft deliverables.
4. Apply quality and safety validation gates.
5. Store versioned artifacts with checksums.

## Output contract
Returns `{ job_id, skill, status, artifacts, provenance, warnings }`.

## Guardrails
No unauthorized data fabrication, credential handling, or unapproved side effects.
