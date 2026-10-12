---
name: epk-build
skill_id: epk-build
title: EPK Build
display_name: EPK Build
owner_agent: epk-builder
version: 2.0
category: music-industry/skills
requires_approval: false
output_schema: schemas/agent-output.schema.json
---
# SKILL.md — EPK Build

## Purpose
Assemble a complete, submission-ready electronic press kit from artist assets, story, and brand positioning — rendered with EPK Design System v2 as a standalone web page and a print-ready layout (use Save as PDF).

Implements `agents/skills/create-an-epk/references/epk-agent.SKILL.md` and `epk-generator.SKILL.md` via `lib/epk/epk-builder-engine.ts`.

## When to use
New EPK needed, or an existing EPK needs a refresh for a specific campaign (release, booking, press, brand).

## Inputs
- Required: `artistName`, `genreMain`, `emailAddress` (the artist's real booking address)
- Recommended: `heroImageUrl` (https), latest release (`releases[]`), at least one streaming link, `currentCity`, `yearStarted`, `artistType[]`
- Optional: `legalName`, `draftBio`, `artistIdentity`, `releases[]`, `popularTracks[]`, `pressQuotes[]` (exact quote + outlet), `pressLinks[]`, `shows[]`, `highlights[]`, `socialStats[]`, riders, manager/label, `accentColor`
- `template`: `general` | `booking` | `media` | `brand` | `one_sheeter`

## Steps
1. Pull brand positioning from ArtistContext; if missing, suggest routing to brand-strategist first.
2. Gather only confirmed facts. If the three required fields are missing, ask for exactly those.
3. Call `build_complete_epk` with every confirmed fact.
4. Read `qa`: fix any `errors`, then tell the artist each `warning` and `assumption` in plain words.
5. Point the artist to My EPKs (`/app/epk`) to preview, download the HTML and CSV (use Save as PDF for a PDF) and share.
6. Set `next_action` to the highest-priority QA warning (usually press photo or latest release).

## Output fields
- `structured_result`: saved EPK id, template, qa report
- `next_action`: the top QA warning, or "Review and share your EPK" when there are none

## Example

**Input:**
```
template=booking; artistName='Solis'; genreMain='Indie R&B'; emailAddress='solis@example.com'
```

**Output:**
```
{saved:true, qa:{passed:true, warnings:['No press photo supplied…','No releases entered…']},
 next_action:'Add a high-res press photo link'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.

