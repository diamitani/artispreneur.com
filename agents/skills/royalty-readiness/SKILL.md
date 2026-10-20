---
name: royalty-readiness
display_name: Royalty Readiness
version: 0.2.0
category: music-industry/skills
requires_approval: false
---
# SKILL.md — Royalty & PRO Readiness

## Purpose
Confirm PRO registration and royalty-collection setup so the artist doesn't leave royalties uncollected after release.

## When to use
Before or shortly after release; also standalone if artist has never registered.

## Inputs
- `pro_registration`: current status from ArtistContext

## Steps
1. Explain that one song earns from four separate places, and each one needs its own setup:
   - **Songwriting performance royalties → a PRO** (ASCAP, BMI, or SESAC in the US; PRS, SOCAN, GEMA and others elsewhere). Join as a writer, then register every song as a work.
   - **US streaming mechanicals (the composition) → The MLC.** Register directly, or confirm your publisher or admin (Songtrust, Sentric, etc.) does it for you.
   - **Digital performance of the recording → SoundExchange.** Covers non-interactive services such as satellite, internet and cable radio (SiriusXM, Pandora radio). It does **not** collect Spotify or Apple Music streams.
   - **Master royalties from streams and downloads → the distributor** (DistroKid, TuneCore, CD Baby, etc.), which pays the recording owner.
2. Check each of the four against the artist's answers. For any that are missing, give the registration steps for that one place. PROs are free to join as a writer in most cases, but tell the artist to confirm current fees on each site.
3. Update ArtistContext.pro_registration once confirmed, and note which of the other three are done.
4. Flag missing items as release-blocking (before release) or post-release tasks (after release).
5. For a song-by-song check of what's already registered, send the artist to the free Royalty Health Check at /royalty-check.

## Output fields
- `structured_result`: updated pro_registration status + steps taken
- `next_action`: the first missing registration (PRO, The MLC, SoundExchange, or distributor)

## References
- references/rights-and-business/how-to-register-with-a-pro.md

## Example

**Input:**
```
pro_registration=none; release in 2 weeks
```

**Output:**
```
{next_action: 'Join BMI or ASCAP as a writer this week (bmi.com / ascap.com), then register your songs with The MLC (themlc.com) and SoundExchange (soundexchange.com) before release day'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.

