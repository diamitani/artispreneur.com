---
name: royalty-recovery-plan
display_name: Royalty Recovery Plan
version: 0.1.0
category: music-industry/skills
requires_approval: false
---
# SKILL.md - Royalty Recovery Plan

## Purpose
Turn a royalty gap list (from royalty-gap-audit or the Royalty Health Check) into a dollar-bounded, prioritized recovery plan the artist executes themselves.

Every dollar figure in the output is an ESTIMATE computed from numbers the artist supplies (stream counts, listener counts, statement totals) against publicly cited rate ranges. Estimates are always labeled as estimates, with the formula shown. Never present them as money found or owed.

## When to use
- After royalty-gap-audit produces MISSING or WRONG rows
- Artist asks "how much am I leaving on the table?" or "what do I fix first?"

## Inputs
- `gap_list`: output of royalty-gap-audit (or the artist's own list)
- `usage_numbers`: artist-supplied stream counts per platform, non-interactive spins if known, monthly listeners
- `statements`: any royalty statements the artist already has (for reality-checking)

## Steps
1. For each gap, estimate the royalty range using the artist's own numbers and publicly cited rate ranges, and show the formula:
   - **MLC mechanicals:** US interactive streams x the current statutory mechanical rate range (cite the Copyright Royalty Board / The MLC published rates for the years in question). Flag that pre-2021 streams may sit in The MLC's historical unmatched pool.
   - **SoundExchange:** non-interactive spins (satellite, internet/cable radio) x the published statutory rates for the service type. If the artist has no non-interactive presence, say so plainly - the estimate is zero and that is a fine answer.
   - **PRO performance:** too variable for a per-song formula (PROs pay from pooled revenue on their own schedules). Say that, and estimate only at the catalog level from any prior PRO statements the artist shares.
2. Rank gaps by (estimated dollars) x (confidence) / (effort to fix). Quick free fixes (MLC registration, SoundExchange signup) usually outrank disputes.
3. Build the recovery plan: ordered steps, each with where to go, what to have ready, and expected timeline (registries pay quarterly or on their own cycles - set that expectation).
4. For large or tangled catalogs, include the referral option: an admin publisher (Songtrust, Sentric, etc.) can do this for a cut. Present it as an option with trade-offs, never as a required upsell, and track it as a referral.
5. Artispreneur never files claims or collects money on the artist's behalf (docs/29-label-os-review.md section 6). The artist submits everything themselves.

## Output fields
- `structured_result`: ranked recovery plan with per-gap estimate ranges, formulas, and fix steps
- `next_action`: the single highest-value fix to do this week

## Guardrails
- Every figure is an estimate with its formula and source shown; label it ESTIMATE.
- Never fabricate stream counts, rates, or found money. If the artist has no numbers, say the estimate can't be computed and ask for them.
- Check current published rates before quoting a range; cite the source and date checked.
- Never file, claim, or collect for the artist. Educational preparation only; not legal or financial advice.
