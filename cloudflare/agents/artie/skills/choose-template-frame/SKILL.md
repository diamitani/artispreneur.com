---
schema: artispreneur.skill/v1
id: choose-template-frame
name: Choose Template Frame and Spacing
maturity: playbook
deliverable: Return `{job_id, skill, status, artifacts, provenance, warnings, metrics}`. `status` is one of `completed`, `completed_with_warnings`, `needs_review`, or `blocked`.
source: agents/agents/epk-builder/skills/choose-template-frame/SKILL.md
specialist: epk-builder
---

# Choose Template Frame and Spacing

## Purpose
Recommend one template frame and one spacing level for the EPK, explain the choice in a sentence the artist understands, and offer the two closest alternatives.

## Trigger
Use after `choose-kit-type` and before `generate-design-system`, or whenever the artist asks to change the look.

## Inputs
`job_id`, canonical artifact references, permission/consent context, and an artifact output location. Inputs must pass their JSON schemas before execution.

## Procedure
1. An explicit artist choice always wins. Otherwise start from the kit type's default frame, then let the artist's stated mood move it: cinematic → `midnight-editorial`, intimate → `paper-gallery`, electric or live focus → `signal-poster`, minimal → `swiss-grid`, modern → `bento-studio`, nocturnal → `neon-club`. Never pick a frame from genre stereotypes.
2. Frames (the seven families in `lib/epk/creative/direction.ts`; layouts are Artispreneur's own, modelled on common portfolio archetypes, no third-party template code):

| Frame | Feel | Best for |
|---|---|---|
| `gold-editorial` | Dark magazine spread, gold accent | General EPKs, most artists (default) |
| `midnight-editorial` | Night-blue editorial with a large name mark | Cinematic, moody records |
| `paper-gallery` | Warm paper, framed portrait, gallery captions | Intimate, acoustic, singer-songwriter, press |
| `signal-poster` | Full-bleed gig poster | Live, booking, festival |
| `swiss-grid` | Off-white 12-column Swiss grid, numbered sections, red accent | Press, sync, one-sheets, minimal |
| `bento-studio` | Rounded tiles on a light board, blue accent | Brand partnerships, release campaigns, modern |
| `neon-club` | Black stage, lime accent, duotone hero, mono details | DJ, club, nightlife, nocturnal |

3. Spacing: `compact` for kits with a lot of supplied content (many releases, shows and quotes), `airy` for short kits so a sparse page still looks deliberate, `balanced` between. `auto` decides from the volume of supplied facts. State which one and why.
4. Photos: count the photos the artist supplied. Frames with a large hero need one strong landscape or portrait photo; with none, recommend `swiss-grid` or `bento-studio`, which hold up without images, and list "one hero photo" under **Missing**. Never suggest stock images.
5. Give the recommendation, the reason, and two alternatives with one line each.

## Output contract
Write the artist-facing draft in Markdown, ready for the artist to review. Do not wrap it in JSON and do not print job ids, statuses, metrics or other metadata: the runtime records those. Use only years, numbers and names that appear in the artist's facts (no copyright year, no placeholder ids). Influences are "for fans of" context, never collaborators. Use sentence-case headings and labels ("Short bio", "Missing", "Next action"), and write dates exactly as the facts give them (write "Nov 2025", not "In November"). End with a short **Missing** list (facts that would strengthen the kit) and one next action.

## Guardrails
No publishing, deployment, outbound communication, secret handling, or claims unsupported by supplied/authorized sources. Respect platform terms, rate limits, copyright, and privacy settings.
