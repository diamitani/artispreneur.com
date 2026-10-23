---
name: registry-lookup-worksheet
display_name: Registry Lookup Worksheet
version: 0.1.0
category: music-industry/skills
requires_approval: false
---
# SKILL.md - Registry Lookup Worksheet

## Purpose
The hands-on comparison worksheet for royalty registries: exactly where to search, what to search for, and how to compare writers, shares, and ID codes across sites so mismatches surface as leads.

The registries (ASCAP, BMI, The MLC, SoundExchange) rate-limit and restrict automated queries, and their terms may prohibit scraping. The artist does every search themselves; this skill produces the worksheet, the search plan, and the comparison method - it does not run the searches.

## When to use
- As the working document inside royalty-gap-audit or royalty-coverage-audit
- Artist asks "how do I actually look this up?" or wants to check a specific song or co-writer

## Inputs
- `songs`: one or more songs with writers, ISRCs, IPI/CAE numbers if known
- `question`: the specific thing to check (registration status, share mismatch, co-writer's PRO, ISWC assignment)

## Steps
1. Build the search plan per song. Official free public searches:
   - **Songview (songview.com)** - combined ASCAP + BMI composition lookup: writers, publishers, shares, ISWC.
   - **ASCAP Repertory (ascap.com/repertory)** and **BMI Repertoire (repertoire.bmi.com)** - per-PRO detail when Songview is ambiguous.
   - **The MLC (portal.themlc.com/search)** - works and recordings matched to mechanicals.
   - **SoundExchange (isrc.soundexchange.com)** - recordings by ISRC.
2. For each search, record the exact query used and the date checked, so results are reproducible.
3. Fill the comparison table per song: per source, the writers, their shares, and the ID codes (IPI/CAE per writer, ISWC per work, ISRC per recording).
4. Mismatch rules - flag a lead when:
   - A writer appears on one registry but not another for the same song.
   - Shares for the same writer differ across sources, or don't total 100%.
   - The same recording shows different ISRCs, or the same work different ISWCs.
   - A name is spelled differently across sources (record both spellings - this is the most common cause of "missing" money).
5. Every lead gets: the two conflicting values, both source URLs, the date checked, and the recommended fix route (correction form, dispute process, or registration).
6. Save as a checklist document the artist can work through and reuse.

## Output fields
- `structured_result`: comparison worksheet (per-song, per-source table) + mismatch leads list
- `next_action`: the first lead to resolve

## Guardrails
- The artist performs all searches on the official sites; never automate queries against these databases and never ask for account credentials.
- Record "no result" honestly; an empty search is a finding (likely MISSING), not a failure to fill in.
- Public search data can lag registrations by weeks - note the date checked and recheck before filing a dispute.
- Educational preparation only; not legal advice.
