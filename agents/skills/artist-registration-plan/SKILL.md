---
name: artist-registration-plan
display_name: Artist Registration Plan
version: 0.1.0
category: music-industry/skills
requires_approval: false
---
# SKILL.md - Artist Registration Plan

## Purpose
Give the artist a ranked, complete plan of everywhere their music should be registered - what each place collects, what it costs, what it needs, and in what order to do it.

## When to use
- New artist setup, or pre-release: "where do I need to register?"
- When royalty-readiness identifies missing streams and the artist wants the full ordered plan

## Inputs
- `artist_profile`: country, solo/band, songwriter + performer roles, label or self-released
- `catalog_status`: songs written, released, upcoming
- `existing_registrations`: what's already done

## Steps
1. Rank the core four (US artist) in order of money at stake and effort:
   1. **PRO (ASCAP / BMI / SESAC / GMR)** - songwriting performance royalties. Join as a writer (bmi.com/join, ascap.com), then register every work. Free or low one-time fee; tell the artist to confirm current fees on the site.
   2. **The MLC (themlc.com)** - US streaming mechanicals on the composition. Free. Register directly, or confirm a publisher/admin does it.
   3. **SoundExchange (soundexchange.com)** - digital performance of the recording on non-interactive services (satellite, internet and cable radio). Free. Register as both rights owner and featured artist where applicable.
   4. **Distributor** - master royalties from streams/downloads; already set if they distribute, otherwise part of DSP setup.
2. Add situational registrations, only when they apply:
   - **AFM & SAG-AFTRA Intellectual Property Rights Distribution Fund (afmsagaftrafund.org)** - for non-featured performers (session musicians, background vocalists) on recordings; also covers certain audiovisual and foreign royalties. Ask whether the artist performs on other people's records.
   - **PPL (ppluk.com)** and **PRS for Music (prsformusic.com)** - UK collection; relevant when the artist has UK/international airplay or is UK-based. Other countries have their own CMOs; name the rule, not an exhaustive list.
   - **Songview note:** ASCAP and BMI share a joint lookup (songview.com), useful for checking co-writers' registrations - registering is still done with each PRO.
3. For each item, list what the artist needs in hand: legal name, IPI/CAE (issued by the PRO after joining), ISRCs (from the distributor), split sheets for co-writes, tax info entered by the artist themselves.
4. Sequence around releases: registrations should land before or at release day; mark anything missing as release-blocking or post-release (matches royalty-readiness).
5. Save as a checklist with status per item.

## Output fields
- `structured_result`: ranked registration plan with per-item requirements and status
- `next_action`: the first missing registration

## Guardrails
- Register only works the artist owns or co-owns.
- Never ask for SSNs, tax IDs, or registry passwords in chat; the artist enters those on the official sites themselves.
- Confirm current fees and eligibility on each official site; don't quote stale fee numbers.
- Educational preparation only; not legal advice.
