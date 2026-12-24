---
schema: artispreneur.skill/v1
id: artist-profile
name: Artist Profile
maturity: needs-tools
blocked_by: a write tool for the artist_context record
deliverable: "`structured_result`: updated ArtistContext object"
source: agents/skills/artist-profile/SKILL.md
specialist: artist-success-orchestrator
---

# SKILL.md — Artist Profile Intake

## Purpose
Capture and maintain the durable ArtistContext record so no other agent has to re-ask basic identity/genre/stage questions.

## When to use
First session with a new artist, or whenever profile fields are missing/stale.

## Inputs
- `artist_name`: string
- `genre`: array<string>
- `stage`: enum (see schema)
- `hometown`: string, optional
- `social_links`: object, optional

## Steps
1. Ask only for fields missing from the existing ArtistContext record.
2. Normalize genre tags against `references/directory-schema.md` genre taxonomy.
3. Classify stage (new/developing/established/professional) using self-reported release count, live show count, and monthly listeners if known.
4. Write/update the record in Supabase `artist_context` table.
5. Return a one-line confirmation summary, not the full record.

## Output fields
- `structured_result`: updated ArtistContext object
- `next_action`: the single most useful immediate follow-up (e.g. set first goal)

## References
- schemas/artist-context.schema.json

## Example

**Input:**
```
"I'm Jade, I make alt-indie rock, released 2 EPs, based in Chicago."
```

**Output:**
```
{stage: developing, genre: [alt-indie rock], hometown: Chicago, next_action: 'Set your top 3 goals for the next 90 days'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
