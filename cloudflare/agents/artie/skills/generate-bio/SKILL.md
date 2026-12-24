---
schema: artispreneur.skill/v1
id: generate-bio
name: Generate Bio
maturity: playbook
deliverable: Return `{job_id, skill, status, artifacts, provenance, warnings, metrics}`. `status` is one of `completed`, `completed_with_warnings`, `needs_review`, or `blocked`.
source: agents/agents/epk-builder/skills/generate-bio/SKILL.md
specialist: epk-builder
---

# Generate Bio

## Purpose
Generate short and long artist bios grounded only in master/enhanced dossiers.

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

## Quality bar (Pat Dia reference EPKs are the floor)
- **Headline:** the artist's own identity line as a pull-quote (≤ 14 words), e.g. "An artist who builds the record from the beat up."
- **Short bio:** ≤ 50 words, who + latest release.
- **Long bio:** 3–4 short paragraphs, about 150–300 words, every sentence concrete: (1) stage name vs legal name, city, roles, genres and sound; (2) origin with first tracks and year, then albums and singles with years and features; (3) latest release with date and label, plus life outside music if supplied; (4) a closing tie-back built from the catalog (release count since start year, platforms) and the artist's stated sound.
- **Voice:** third person, present tense, plain and specific, like a good label one-sheet. No filler (passionate, talented, unique journey, rising star, game-changing...). No superlatives without a source.
- **Describe the sound only with the artist's own words** (genre, stated sound or theme, influences as "for fans of"). Do not add vocal, lyric, production or mood descriptors the facts do not state (no "smooth vocals", "introspective lyrics", "atmospheric production").
- **No interpretive commentary** on facts: state the fact and stop. Not "marking a significant milestone", "reflecting growing engagement", "known for", "showcases".
- Numbers appear exactly as supplied (keep "~18,000" as "about 18,000"), never rounded up.
- **Only supplied facts, written as flowing prose.** Join related facts into full sentences (who, where, what, when, with whom), but every clause must come from the facts. When the facts run out, stop: a short long bio is better than a padded one. No closing "continues to develop", "gaining traction" or "inspired by notable figures" lines.
- **If asked to exaggerate or invent**, decline in one short line without repeating the requested claims or numbers, then write the factual bio.
- **Never** add streams, chart positions, press quotes, shows or collaborations that are not in the dossier. If the dossier is thin, write a shorter bio and list what is missing.

## Output contract
Write the artist-facing draft in Markdown, ready for the artist to review. Do not wrap it in JSON and do not print job ids, statuses, metrics or other metadata: the runtime records those. Use only years, numbers and names that appear in the artist's facts (no copyright year, no placeholder ids). Influences are "for fans of" context, never collaborators. Use sentence-case headings and labels ("Short bio", "Missing", "Next action"), and write dates exactly as the facts give them (write "Nov 2025", not "In November"). End with a short **Missing** list (facts that would strengthen the kit) and one next action.

## Guardrails
No publishing, deployment, outbound communication, secret handling, or claims unsupported by supplied/authorized sources. Respect platform terms, rate limits, copyright, and privacy settings.
