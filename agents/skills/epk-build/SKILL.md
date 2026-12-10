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


## Executable private kit workflow

Use this path after conversational intake when the artist wants comparable design drafts without a hosted model call. It is the local execution path, not a public publishing tool.

1. Normalize one artist-approved brief to the strict schema in `lib/epk/executable-skill.ts`. Choose the audience, artist facts and one or more existing render families. Never infer a streaming URL or a contact.
2. Execute `npm run epk:skill -- <brief.json> <new private output directory>`. If needed, set `CHROMIUM_PATH` to an installed Chromium executable. The command validates the brief, runs the existing EPK engine and claims audit, then renders each variant with the same facts.
3. Open each HTML at mobile and desktop widths and inspect every PDF page. Read `receipt.json` for G1–G7 and warnings. A PDF can render successfully while the kit still needs input. Call out the missing link, photo or live-show details before any publish or share decision.
4. Compare variants by composition and audience fit, not only color. Keep the same names, release dates, facts and contact across layouts. Report which artifacts rendered and what the user must verify or approve.

See [ArtistEPKs and Presenton implementation notes](references/artist-epks-and-presenton.md).

## Default Artie premium kit (Meriwether workflow)

Run `npm run epk:skill -- <premium-brief.json> <new-private-output-directory>`.
The executable contract is `premiumBrief` in `lib/epk/premium-epk.ts`. Start with
artist-approved bio and press assets, then research the official platform
catalog, dated audience evidence or attributable press, and official links.
Attach the source for every release, press item, metric and photo; use only a
confirmed booking contact. Public availability does not give permission to
reuse a photo. Use sourced, locally embedded JPEG files, not remote image URLs
or stock substitutions. Mark artwork separately. Keep any metric's observation
date, and show unknown dates only at the precision established by evidence.

The default uses the Meriwether print-first composition: full-bleed artist
cover, editorial bio and second portrait, asymmetrical gallery with dated
catalog, then sourced proof, links and booking. The same design renders as
responsive HTML and a four-page Letter PDF. A thin brief writes only a
`needs_input` receipt, never an empty kit that looks final. Chromium checks
image decode and size, horizontal overflow and print/footer collisions. Then
inspect all four rendered pages, the mobile cover and the gallery. The output
stays `review_required` and private until that review and the separate
publication step. Do not offer variants as a substitute for a passing master.
