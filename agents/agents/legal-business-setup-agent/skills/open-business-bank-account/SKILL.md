---
name: open-business-bank-account
display_name: Open Business Bank Account
version: 0.1.0
category: business/legal
requires_approval: false
---
# Open Business Bank Account

## Purpose
Execute domain capability for Open Business Bank Account within Legal & Entity Setup Agent.

## Trigger
Invoked during Legal & Entity Setup Agent execution or delegated by master orchestrator.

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
