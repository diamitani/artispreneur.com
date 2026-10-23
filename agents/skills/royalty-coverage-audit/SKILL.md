---
name: royalty-coverage-audit
display_name: Royalty Coverage Audit
version: 0.1.0
category: music-industry/skills
requires_approval: false
---
# SKILL.md - Royalty Coverage Audit

## Purpose
The full-case version of the royalty audit: confirm who the artist is, rebuild their complete catalog, check every collection route that could owe them money, cross-check registries against each other, and write up a cited report with deadline-sensitive cases first.

This is a guided, multi-session workflow. Every lookup is performed by the artist (or the operator via the /royalty-check process) on the official free databases - this skill never performs lookups itself and never claims coverage it has not verified.

## When to use
- Established artist with a real catalog who has never audited
- Artist signed or was signed to a label/publisher and suspects gaps
- "Do the full audit" / annual catalog hygiene

## Inputs
- `identity`: legal name, all performer/writer names, IPI/CAE, past band or label affiliations
- `catalog_seed`: discography from the artist plus their distributor/EPK data
- `history`: PRO, publisher/admin, label, union (AFM/SAG-AFTRA) affiliations past and present

## Steps
1. **Confirm identity.** Record every name spelling and every IPI/CAE. Registry mismatches are usually name mismatches.
2. **Rebuild the catalog.** One row per song: title, all writers with shares, ISRC, ISWC if known, release date, label/distributor. Cross-check against the artist's distributor catalog and EPK discography; mark unverifiable rows as UNVERIFIED.
3. **Check each collection route, by hand, and record FOUND / MISSING / WRONG / NOT-CHECKED per song:**
   - PRO (ASCAP/BMI via Songview, ascap.com/repertory, repertoire.bmi.com; SESAC/GMR direct) - songwriting performance.
   - The MLC (portal.themlc.com/search) - US streaming mechanicals; check the historical unmatched pool for pre-2021 releases.
   - SoundExchange (isrc.soundexchange.com) - non-interactive digital performance of recordings; check both rights-owner and featured-artist sides.
   - AFM & SAG-AFTRA Fund (afmsagaftrafund.org) - if the artist did session work or appears as a non-featured performer on others' recordings.
   - PPL (ppluk.com) / PRS for Music (prsformusic.com) - when there is UK/international airplay; other territories via the local CMO.
   - Distributor statements - master royalties; confirm every released track is actually delivered and earning.
4. **Cross-registry mismatch pass.** Compare writers, ownership shares, and ID codes (IPI/CAE, ISWC, ISRC) across the sources checked. Every disagreement is a lead: record both values, both sources, and the date checked.
5. **Write the cited report.** Every finding carries its source and date checked. Order cases by deadline sensitivity first (unmatched/missing money with holding-period or back-claim limits), then by estimated value (estimates labeled, formulas shown per royalty-recovery-plan).
6. End every case with the exact fix route and what documentation to have ready. The artist files everything themselves; Artispreneur never files or collects on their behalf (docs/29-label-os-review.md section 6).

## Output fields
- `structured_result`: cited audit report (identity record, catalog table, per-route grid, mismatch leads, deadline-ordered case list)
- `next_action`: the first deadline-sensitive case

## Guardrails
- Never claim a check was run when it wasn't; NOT-CHECKED is an allowed and honest status.
- No registry passwords, no SSNs; the artist enters sensitive data on official sites only.
- Only works the artist owns, co-owns, or performed on.
- Estimates are labeled estimates. Sources and dates checked are mandatory on every finding.
- Educational preparation only; recommend an entertainment attorney or royalty auditor for disputes.
