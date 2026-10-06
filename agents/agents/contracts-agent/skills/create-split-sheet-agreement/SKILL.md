---
name: create-split-sheet-agreement
display_name: Create Split Sheet Agreement
version: 0.1.0
category: business/legal
requires_approval: false
---
# Create Split Sheet Agreement

## Purpose
Execute domain capability for Create Split Sheet Agreement within Contracts Agent.

## Trigger
Invoked during Contracts Agent execution or delegated by master orchestrator.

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
