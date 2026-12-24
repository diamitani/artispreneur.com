---
schema: artispreneur.skill/v1
id: knowledge-ingestion
name: Knowledge Ingestion
maturity: needs-tools
blocked_by: a document ingestion and memory-write tool
deliverable: "`structured_result`: extracted facts + storage location"
source: agents/skills/knowledge-ingestion/SKILL.md
specialist: artist-success-orchestrator
---

# SKILL.md — Knowledge Ingestion

## Purpose
Bring a new artist document (bio draft, past contract, existing EPK) into the workspace as a usable reference or Project input.

## When to use
Artist uploads/shares an existing document that should inform future agent runs.

## Inputs
- `document`: file or text
- `intended_use`: enum matching agent domains

## Steps
1. Classify the document's relevant domain (EPK, contract, brand, financial, etc.).
2. Extract structured facts into ArtistContext or a Project record as appropriate.
3. Store the original file in Google Drive / S3 backup per storage policy.
4. Route a summary to the owning specialist agent for that domain.

## Output fields
- `structured_result`: extracted facts + storage location
- `next_action`: which agent should act on this new information

## References
- None required

## Example

**Input:**
```
Artist uploads an old EPK PDF.
```

**Output:**
```
{extracted: {bio: '...', links: [...]}, next_action: 'Run epk-build to refresh with current positioning'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
