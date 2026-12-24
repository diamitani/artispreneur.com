---
schema: artispreneur.skill/v1
id: generate-epk
name: Generate EPK
maturity: playbook
deliverable: Return `{job_id, skill, status, artifacts, provenance, warnings, metrics}`. `status` is one of `completed`, `completed_with_warnings`, `needs_review`, or `blocked`.
source: agents/agents/epk-builder/skills/generate-epk/SKILL.md
specialist: epk-builder
---

# Generate EPK

## Purpose
Render the final semantic HTML and PDF EPK from approved inputs and pass them through quality gates.

## Trigger
Use when the Artispreneur EPK workflow reaches this production stage or a harness explicitly invokes this capability.

## Inputs
`job_id`, canonical artifact references, permission/consent context, and an artifact output location. Inputs must pass their JSON schemas before execution.

## Procedure
1. Validate scope, consent, input freshness, and source allowlist.
2. Perform only the task named by this skill.
3. Preserve source URL/provider, retrieval timestamp, confidence, warnings, and visibility on every externally-derived field.
4. Write a versioned structured artifact and a human-readable markdown/CSV counterpart where applicable.
5. Return blockers rather than guessing.

## Quality bar (minimum: the Pat Dia reference EPKs; beat them, never fall below)
Reference: `agents/references/epk/examples/pat-dia-bar/notes.md`. Target 3 Letter pages, no half-empty last page.
1. **Page 1 — cover.** Ticker of verifiable milestones (credit line, release titles with dates, platforms, label, city; 3+ items or omit). Eyebrow `ELECTRONIC PRESS KIT · GENRES`. Oversized artist name with an accent on the second word, one-sentence positioning tagline, two CTAs (Listen to the music / Book [Artist]), meta strip (Based in · Since · Latest release (year)).
2. **Stat row.** 2–4 numbers, each derived from the catalog or intake: release count, start year, largest track count ("Tracks on [album]"), music-platform count, shows listed, followers ≥ 1,000 only when supplied. Never estimated.
3. **About.** Pull-line headline (the artist's identity line), then 3–4 factual paragraphs: stage vs legal name, city, roles and genres; first tracks and years; albums and singles with features; latest release with label; life outside music when supplied; closing tie-back that restates the catalog (count, years, platforms) and the artist's stated sound. Real artist photo beside it.
4. **Page 2 — music.** 3 featured-release cards (newest + strongest projects) with real cover art, eyebrow `LATEST · TYPE · YEAR`, title, 1–2 line factual blurb (date, length or track count, label, credits, standout tracks) and a platform CTA that matches the link (Watch on YouTube → / Listen on Apple Music → / Play on Spotify →). Then the discography table (title · type · year), popular-track chips, and the credits block (Artist, Legal name, role credits, Label, P.R.O.).
5. **Page 3 — reach and booking.** Listen & follow tiles with handles; a fact sheet with monogram (Based in, Legal name, Genre, Role, Active since, Label, Latest release, Booking email); the booking band: "Book [Artist]", one-line instruction, a "what to include" row (live shows: date, city, venue/capacity, set length, offer; production; features; press & brands) and the booking email button. Footer: © year Artist / Legal name · Electronic Press Kit.
6. **Design.** Editorial poster look: letter-spaced small-caps labels, oversized display type, one accent colour, cards and chips, generous whitespace, print stylesheet. Responsive with no sideways scroll.
7. **Truth.** Every number, title, date, credit and link comes from the intake or a sourced record. Missing items are omitted from the public kit and listed as `missing[]` warnings for the artist. Never invent streams, quotes, press, shows or awards.

## Output contract
Write the artist-facing draft in Markdown, ready for the artist to review. Do not wrap it in JSON and do not print job ids, statuses, metrics or other metadata: the runtime records those. Use only years, numbers and names that appear in the artist's facts (no copyright year, no placeholder ids). Influences are "for fans of" context, never collaborators. Use sentence-case headings and labels ("Short bio", "Missing", "Next action"), and write dates exactly as the facts give them (write "Nov 2025", not "In November"). End with a short **Missing** list (facts that would strengthen the kit) and one next action.

## Guardrails
No publishing, deployment, outbound communication, secret handling, or claims unsupported by supplied/authorized sources. Respect platform terms, rate limits, copyright, and privacy settings.
