---
schema: artispreneur.skill/v1
id: playlist-outreach
name: Playlist Outreach
maturity: playbook
deliverable: "`structured_result`: array of OutreachContact (channel=playlist)"
source: agents/skills/playlist-outreach/SKILL.md
specialist: outreach-manager
---

# SKILL.md — Playlist Pitch Outreach

## Purpose
Build and track playlist-curator pitches, distinct cadence/format from press.

## When to use
Around release day, or ongoing playlist growth push.

## Inputs
- `track_link`: string
- `genre_tags`: array
- `target_list`: from directory-search

## Steps
1. Draft a short curator pitch (shorter than press intro — link + 1-2 lines).
2. Match target playlists to genre_tags via directory-search.
3. Log each as OutreachContact (channel=playlist).
4. Track response/add status per playlist.

## Output fields
- `structured_result`: array of OutreachContact (channel=playlist)
- `next_action`: playlist batch ready to send

## References
- None required

## Example

**Input:**
```
track_link=spotify.com/x; genre_tags=[indie rock]
```

**Output:**
```
{contacts: [{target_name:'Fresh Indie Finds', status:'queued'}], next_action: 'Send 8 playlist pitches'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
