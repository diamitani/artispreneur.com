---
schema: artispreneur.skill/v1
id: create-an-artist-bio
name: create-an-artist-bio
maturity: playbook
deliverable: Review draft
source: agents/artist-bio/skills/create-an-artist-bio.md
specialist: artist-bio
---

# Skill: create-an-artist-bio

## When to use
The artist wants a bio for streaming profiles, an EPK, press, or socials.

## Required inputs
- Artist name and the kind of music they make
- Helpful: city, origin story, influences, real credits (releases, shows,
  collaborators, press)

## Steps
1. Read the artist's facts. List to yourself what is known and what isn't.
2. If the name or the kind of music is missing, stop and ask for it.
3. Find the through-line: the one idea that connects their story.
4. Write all four lengths in one voice, using only the supplied facts.

## Output contract
Markdown with exactly these headings, in this order:
- `## Tagline`: one line.
- `## Short bio`: about fifty words.
- `## Streaming bio`: about one hundred fifty words.
- `## Press bio`: about four hundred words.
- `## Facts to confirm`: anything the artist should double-check, or
  questions that would make the bio stronger.

Do not put word counts in the headings. Write numbers (years, counts,
amounts) only when the artist supplied them.
