---
schema: artispreneur.skill/v1
id: taste-review
name: Taste Review
maturity: playbook
deliverable: Return `{job_id, skill, status, artifacts, provenance, warnings, metrics}`. `status` is one of `completed`, `completed_with_warnings`, `needs_review`, or `blocked`.
source: agents/agents/epk-builder/skills/taste-review/SKILL.md
specialist: epk-builder
---

# Taste Review

## Purpose
Run the finishing pass that makes the kit look and read like a designer and an editor touched it: fix machine-sounding copy and confirm the automated visual checks passed.

## Trigger
Use after `generate-epk` renders a draft and before the artist is asked to approve it.

## Inputs
`job_id`, canonical artifact references, permission/consent context, and an artifact output location. Inputs must pass their JSON schemas before execution.

## Procedure
1. Copy pass on every bio, tagline and heading. Remove or rewrite (adapted from Taste Skill's copy-tells reference, MIT, (c) 2026 Leonxlnx):
   - Filler words that stand in for a fact: delve, tapestry, testament to, realm, embark, unleash, elevate, seamless, cutting-edge, game-changer, world-class, unparalleled, "sonic landscape".
   - Stock lines: "burst onto the scene", "a force to be reckoned with", "takes listeners on a journey", "pushing the boundaries", "it's not just X, it's Y".
   - Puffery: "serves as", "stands as", "in the heart of", "where X meets Y". Say "is" or "has", or name the city.
   - Residue: `[CONFIRM]` left in published copy, `{{tokens}}`, markdown marks, "Certainly!".
   - Invented specifics: any number, date, venue, outlet or name not in the artist's facts. Remove it, do not soften it.
   - More than two em dashes or more than one exclamation mark in the bio.
   The fix for each is the artist's own fact said plainly. With no fact, a shorter plain line.
2. Visual pass. `npm run epk:taste` renders each frame at 1440, 768 and 390 px and in print, and fails the kit for: sideways scrolling, margins more than 40 px off-centre, text touching the screen edge on phones, an empty stretch over 600 px, fewer supplied photos on the page than were given (up to eight), text under WCAG AA contrast, words or years split across two lines, and tap targets under 24 px. A grid with a lone last item or a hole is a warning. Report what it found; never mark the visual review approved yourself.
3. Print: the Letter PDF should be three pages or fewer for a general kit. Say so if it runs longer.
4. List each fix made, then anything still open under **Missing**.

## Output contract
Write the artist-facing draft in Markdown, ready for the artist to review. Do not wrap it in JSON and do not print job ids, statuses, metrics or other metadata: the runtime records those. Use only years, numbers and names that appear in the artist's facts (no copyright year, no placeholder ids). Influences are "for fans of" context, never collaborators. Use sentence-case headings and labels ("Short bio", "Missing", "Next action"), and write dates exactly as the facts give them (write "Nov 2025", not "In November"). End with a short **Missing** list (facts that would strengthen the kit) and one next action.

## Guardrails
No publishing, deployment, outbound communication, secret handling, or claims unsupported by supplied/authorized sources. Respect platform terms, rate limits, copyright, and privacy settings.
