---
name: epk-build
display_name: Epk Build
version: 0.1.0
category: music-industry/skills
requires_approval: false
---
# SKILL.md — EPK Build

## Purpose
Assemble a complete, submission-ready electronic press kit from artist assets, story, and brand positioning.

## When to use
New EPK needed, or existing EPK needs a refresh for a specific campaign (release, booking, press).

## Inputs
- `artist_context`: ArtistContext (brand positioning if available)
- `assets`: list of available links/files (photos, music, socials)
- `purpose`: enum: release | booking | press | general

## Steps
1. Pull brand positioning from ArtistContext; if missing, flag and suggest routing to brand-strategist first.
2. Draft 3 bio lengths: 1-sentence, 1-paragraph, full bio.
3. Build asset checklist: press photo (high-res), logo, music links, socials, press quotes, tour dates if relevant — mark each present/missing.
4. Draft the one-sheet summary combining bio + highlights + links.
5. Save as a Project record (type=epk) with checklist and assets array.
6. Flag missing high-priority assets as the next_action.

## Output fields
- `structured_result`: Project object (type=epk) with bios, checklist, one-sheet text
- `next_action`: highest priority missing asset or approval step

## References
- schemas/project.schema.json

## Example

**Input:**
```
purpose=booking; assets=[spotify link, 2 photos, no logo]
```

**Output:**
```
{checklist: [{item:'logo', done:false}, ...], next_action: 'Upload a logo/press photo — currently missing'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.

