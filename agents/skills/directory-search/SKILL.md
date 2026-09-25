---
skill_id: directory-search
title: Directory Search (Guarded)
owner_agent: outreach-manager / booking-manager
version: 1.0
output_schema: schemas/agent-output.schema.json
---

# SKILL.md — Directory Search (Guarded)

## Purpose
Provide scoped, relevant results from the blog/playlist/radio/podcast/press/venue directory without ever exposing the full dataset in context.

## When to use
Any time an agent needs outreach targets.

## Inputs
- `channel`: blog|playlist|radio|podcast|press|venue
- `genre_tags`: array
- `market`: optional string (for venues)
- `limit`: int, default 15

## Steps
1. Query the Supabase directory tables (imported from the source CSVs) filtered by channel + genre_tags (+ market for venues).
2. Return only `limit` rows, ranked by genre-tag match relevance.
3. Never return the full table or unrelated genres.
4. Format results as OutreachContact-ready rows (target_name, target_contact, channel, genre_tags).

## Output fields
- `structured_result`: bounded list of matching contacts
- `next_action`: hand list to media-outreach/playlist-outreach/booking-outreach

## References
- references/directory-schema.md

## Example

**Input:**
```
channel=blog; genre_tags=[alt-indie rock]; limit=10
```

**Output:**
```
{results: [{target_name:'Indie Blog X', channel:'blog', genre_tags:['alt-indie rock']}, ...]}
```
