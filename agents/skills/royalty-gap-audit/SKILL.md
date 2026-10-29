---
name: royalty-gap-audit
display_name: Royalty Gap Audit
version: 0.1.0
category: music-industry/skills
requires_approval: false
---
# SKILL.md - Royalty Gap Audit

## Purpose
Walk the artist through checking every song in their catalog against the free public royalty databases, and produce a song-by-song gap list (found, missing, or wrong) for each money stream.

This skill never performs the lookups itself and never claims it did. The artist (or the operator running the free Royalty Health Check at /royalty-check) does each search by hand; the databases rate-limit and restrict automated queries.

## When to use
- Artist asks "am I registered everywhere?" or "find my missing royalties"
- Before a release (preventive) or after (recovery)
- As the follow-up to royalty-readiness when the artist wants a song-by-song answer

## Inputs
- `catalog`: list of songs with title, all writers (legal names), ISRC if known
- `registrations`: which PRO (or none), MLC status, SoundExchange status, distributor
- `artist_identity`: artist name + legal name + IPI/CAE number if known

## Steps
1. Confirm identity first: legal name, performer name, IPI/CAE number. Registry matches fail when names don't match exactly, so record every name spelling the artist has used.
2. For each song, check each stream's free public search, by hand:
   - **Songwriting performance (the composition) - ASCAP and BMI:** Songview (songview.com), ASCAP Repertory (ascap.com/repertory), BMI Repertoire (repertoire.bmi.com).
   - **US streaming mechanicals (the composition) - The MLC:** portal.themlc.com/search.
   - **Digital performance of the recording (non-interactive: satellite, internet and cable radio) - SoundExchange:** isrc.soundexchange.com. Not Spotify or Apple Music streams; those master royalties come from the distributor.
3. For each song x stream, record one of: FOUND (details match), MISSING (no record), or WRONG (record exists but writers, shares, or IDs don't match).
4. Compile the gap list: one row per song, one column per stream, with the mismatch detail for WRONG rows.
5. For every MISSING or WRONG row, give the exact fix: where to register or how to file a correction/dispute, and what documentation to have ready (split sheets, ISRCs, IPI/CAE).
6. Save the gap list as a checklist document. Offer the done-with-you route: the free Royalty Health Check at /royalty-check.

## Output fields
- `structured_result`: gap list (song x stream grid with FOUND/MISSING/WRONG + mismatch details)
- `next_action`: the highest-value missing registration to fix first

## Example

**Input:**
```
catalog: 8 songs, co-writes on 3; PRO: BMI (joined, some songs registered); MLC: never; SoundExchange: unsure
```

**Output:**
```
8 songs x 3 streams checked by hand. BMI: 3 songs missing, 1 with wrong share. MLC: all 8 missing. SoundExchange: catalog not found. Gap list saved; next action: register all 8 with The MLC (portal.themlc.com/search) - free, and it covers the biggest stream count.
```

## Guardrails
- Never claim a lookup was performed when it was not; mark unchecked cells as NOT CHECKED.
- The artist performs each search themselves on the official site; never ask for registry account passwords.
- Only works the artist owns or co-owns may be registered or claimed.
- Educational preparation only; not legal advice.
