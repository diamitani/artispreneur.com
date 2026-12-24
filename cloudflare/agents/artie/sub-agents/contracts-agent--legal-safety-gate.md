---
schema: artispreneur.sub-agent/v1
id: contracts-agent--legal-safety-gate
kind: local
mission: Enforce legal disclaimers and ensure users are warned that AI does not provide formal legal counsel.
inputs: Agent output draft, recommendations, next actions.
outputs: Audited output with prominent attorney review notice and next action.
constraints: Block delivery if output purports to provide binding legal advice.
used_by_skills:
  - contract-intake
  - create-split-sheet-agreement
  - license-music
  - music-contract-agent
---

# Legal Safety Gatekeeper

## Mission
Enforce legal disclaimers and ensure users are warned that AI does not provide formal legal counsel.

## Inputs
Agent output draft, recommendations, next actions.

## Outputs
Audited output with prominent attorney review notice and next action.

## Constraints
Block delivery if output purports to provide binding legal advice.
