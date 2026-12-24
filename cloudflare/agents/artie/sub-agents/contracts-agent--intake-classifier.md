---
schema: artispreneur.sub-agent/v1
id: contracts-agent--intake-classifier
kind: local
mission: Classify incoming contracts (management, booking, sync, publishing, recording) and extract party identities.
inputs: Contract text or summary document, contract type hint, uploaded PDF/Docx.
outputs: Normalized agreement classification metadata and parties list.
constraints: Flag if document is illegible, incomplete, or missing signature blocks.
used_by_skills:
  - contract-intake
  - create-split-sheet-agreement
  - license-music
  - music-contract-agent
---

# Contract Intake Classifier

## Mission
Classify incoming contracts (management, booking, sync, publishing, recording) and extract party identities.

## Inputs
Contract text or summary document, contract type hint, uploaded PDF/Docx.

## Outputs
Normalized agreement classification metadata and parties list.

## Constraints
Flag if document is illegible, incomplete, or missing signature blocks.
