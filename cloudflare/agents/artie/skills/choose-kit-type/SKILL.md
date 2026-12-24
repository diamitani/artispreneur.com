---
schema: artispreneur.skill/v1
id: choose-kit-type
name: Choose Press Kit Type
maturity: playbook
deliverable: Return `{job_id, skill, status, artifacts, provenance, warnings, metrics}`. `status` is one of `completed`, `completed_with_warnings`, `needs_review`, or `blocked`.
source: agents/agents/epk-builder/skills/choose-kit-type/SKILL.md
specialist: epk-builder
---

# Choose Press Kit Type

## Purpose
Pick the kind of press kit the artist actually needs (general, booking, festival, DJ/club, media, brand, release, sync or one-sheet) from what they said, and list the facts that kit cannot go out without.

## Trigger
Use at the start of every EPK request, before design or rendering, and whenever the artist names a new goal ("pitch festivals", "send to brands").

## Inputs
`job_id`, canonical artifact references, permission/consent context, and an artifact output location. Inputs must pass their JSON schemas before execution.

## Procedure
1. Read the artist's goal in their own words. Match it to one kit type below. If nothing matches, use `general` and say so in one line. If two match ("festival DJ set"), pick the one for the reader the artist named first and mention the other.
2. Kit types (registry: `lib/epk/kit-types.ts`, the single source of truth):

| Kit type | Reader | Default frame | Spacing | Deck slides |
|---|---|---|---|---|
| `general` | Press, labels, curators | gold-editorial | auto | cover, story, music, proof, links, contact |
| `booking` | Venues, promoters, buyers | signal-poster | compact | cover, live, music, rider, contact |
| `festival` | Festival programmers | signal-poster | compact | cover, live, proof, music, rider, contact |
| `dj` | Clubs, nights, residencies | neon-club | compact | cover, live, music, rider, contact |
| `media` | Journalists, editors, podcasts | swiss-grid | airy | cover, story, proof, music, contact |
| `brand` | Brands, agencies, sponsors | bento-studio | balanced | cover, audience, story, proof, contact |
| `release` | Curators, blogs, radio for one release | bento-studio | balanced | cover, music, story, proof, links, contact |
| `sync` | Music supervisors | swiss-grid | airy | cover, music, story, contact |
| `one-sheet` | A quick send to anyone | swiss-grid | compact | cover, music, contact |

3. Check the kit's required facts against what the artist supplied. List each missing one under **Missing**. Never fill a required fact with a guess, an estimate or an example.
4. Say which renderer template and audience view the kit uses, its default frame and spacing, and that the artist can override both.
5. If the kit has a deck, say a slide deck can follow once the EPK is approved (see `build-press-deck`).

## Output contract
Write the artist-facing draft in Markdown, ready for the artist to review. Do not wrap it in JSON and do not print job ids, statuses, metrics or other metadata: the runtime records those. Use only years, numbers and names that appear in the artist's facts (no copyright year, no placeholder ids). Influences are "for fans of" context, never collaborators. Use sentence-case headings and labels ("Short bio", "Missing", "Next action"), and write dates exactly as the facts give them (write "Nov 2025", not "In November"). End with a short **Missing** list (facts that would strengthen the kit) and one next action.

## Guardrails
No publishing, deployment, outbound communication, secret handling, or claims unsupported by supplied/authorized sources. Respect platform terms, rate limits, copyright, and privacy settings.
