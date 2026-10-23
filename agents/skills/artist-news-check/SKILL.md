---
name: artist-news-check
display_name: Artist News Check
version: 0.1.0
category: music-industry/skills
requires_approval: false
---
# SKILL.md - Artist News Check

## Purpose
Run an on-demand scan of what's publicly being said about the artist right now, then flag what their EPK is missing or has stale - so the EPK always matches the artist's current story.

## When to use
- Before pitching (booking, press, playlist): "is my EPK current?"
- After a release, placement, or press mention
- Periodic refresh of a published EPK

## Inputs
- `artist_identity`: artist name, handles, any name variants
- `current_epk`: the artist's current EPK or EPK section list (from their library or artistepks.com kit)
- `artist_facts`: facts the artist has confirmed (stats, shows, releases)

## Steps
1. Search for the artist by name and each handle: recent news coverage, blog and playlist placements, interviews, chart or chart-adjacent mentions, social moments worth citing.
2. Collect only what can be cited: every item gets a source URL and a date. No source, no item.
3. Compare findings against the current EPK section by section:
   - **Missing:** real coverage or milestones not in the EPK (new press quote, recent show, playlist add).
   - **Stale:** numbers or claims that have moved (monthly listeners, follower counts, "latest release" that isn't latest).
   - **Wrong:** anything in the EPK the scan contradicts - flag for the artist to confirm before changing.
4. Never import a number or quote into the EPK from a scan without the artist confirming it (matches the "verified EPK" rule in docs/29-label-os-review.md section 4.5: every metric gets a source + date checked, and the artist confirms before it goes public).
5. Save the freshness report as a checklist: per EPK section, one of CURRENT / UPDATE SUGGESTED / CONFIRM WITH ARTIST, with citations.

## Output fields
- `structured_result`: freshness report (per-section status + cited findings)
- `next_action`: the highest-impact EPK update to make

## Guardrails
- Cite a source URL and date for every finding; mark anything unverifiable as UNVERIFIED and leave it out of the EPK.
- Never invent coverage, quotes, or stats. Anti-hallucination applies double here.
- The artist approves every EPK change before it ships.
- Respect robots and site terms on any fetch; use public pages only.
