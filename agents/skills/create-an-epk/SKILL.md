---
name: create-an-epk
display_name: EPK Builder
desk: press
agent: Publicist
version: 2.0.0
category: Studio
tier: free
requires_approval: false
capabilities: [upload, vision, docgen]
tools: [get_epk_variant_spec, validate_epk, build_complete_epk]
outputs: [epk, pdf, md, csv]
typical_minutes: 25
source: EPK Agent doc + EPK Section Build Spec v1.0 (Oct 1 2026)
---
# EPK Builder

A press kit built for the person reading it — booker, press, brand, or festival.

## When to use
- Triggers: "Build my EPK"
- Runs on: Publicist (your AI agent team), workflow `epk-build`

## Inputs
| Input | Required | Source | Notes |
|---|---|---|---|
| Who the EPK is for (press, booking, brands, festivals, release campaign) | yes | artist | never guessed |
| Artist name, booking email, genre, artist type, city, and a Spotify or Apple Music link | yes | artist | never guessed |
| Per-platform social numbers (audience, likes, comments, shares, views, posts in 30/90 days) | if available | artist | never guessed |
| Releases, credits, shows, press quotes with links, riders, press photo | if available | artist | never guessed |

Ask for every missing required input in ONE message. Unknown stays unknown.

## Steps
1. Intake: format the answers into master.md (Gate G1)
2. Extract music metadata and the discography
3. Analyze the sound from 4+ catalog tracks (Sound Summary, Gate G4)
4. Extract social data and compute the Engagement Score (Gate G5)
5. Analyze press links (Gate G2) and compile enhanced.md
6. Generate bios with the storyline angle (Gate G3, up to 3 rewrites)
7. Apply the design system and render HTML/PDF (Gate G7)
8. Report the gates and the next fixes

### Workflow acceptance checks (EPK Agent — full build)
1. **Format inputs into the master .md** — in: EPK questions (identity, roots, music, links, socials, contacts, riders, media) → out: master.md. Accept: Gate G1: name, email, genre, artist type, one Spotify or Apple Music link; missing fields listed (`build_complete_epk → formatInputs`)
2. **Extract music metadata** — in: Releases, DSP links, uploaded tracks → out: Discography rows (title, type, year, label, tracks, link). Accept: Every row traces to an artist-stated release or a catalog track; no invented credits (`extractMusicMetadata / Catana extractCatalogMetadata`)
3. **Analyze the music theme (Sound Summary)** — in: ≥4 previews: key/mode, tempo, brightness, length; genre tags → out: One-line Sound Summary + method note. Accept: Gate G4: fewer than 4 previews hides the block; felt tempo halves above 130 BPM; keys under 0.60 confidence excluded (`lib/epk/spec-v1 computeSoundSummary`)
4. **Extract social data** — in: Per-platform audience, likes, comments, shares, views, posts (30d/90d), growth → out: Per-platform stats table. Accept: Counts are artist-stated or read from a connected account; Spotify/Apple are reach only (`extractSocialMediaData`)
5. **Calculate the Engagement Score** — in: Per-platform stats → out: Score 0–100, tier, strongest platform, version. Accept: Gate G5: engagement_v1 formula; fewer than 2 platforms with data prints Insufficient data (`lib/epk/spec-v1 computeEngagementV1`)
6. **Analyze link contents (press)** — in: Press links and quotes → out: Press summaries with outlet + URL. Accept: Gate G2: every quote has a source link (`analyzeLinkContents`)
7. **Create the discography** — in: Discography rows → out: discography.csv. Accept: CSV columns match the discography table (`createDiscographyCsv`)
8. **Compile the enhanced .md** — in: master.md + all computed blocks → out: enhanced.md. Accept: Every number in enhanced.md exists in the computed data (`compileEnhancedData`)
9. **Generate bios (tagline, short, standard, long, pitch)** — in: enhanced.md; storyline angle → out: Bios. Accept: Gate G3: no filler, no placeholders, no invented facts; up to 3 rewrites then needs_review (`generateBios`)
10. **Apply the design system** — in: Template, genre, accent colour → out: design-system.md. Accept: Brand tokens; AA contrast (`generateDesignSystem`)
11. **Generate the EPK (HTML + PDF)** — in: Bios, data, design system → out: epk.html; epk.pdf; data.json. Accept: Gate G7: 7 files, AA contrast, readable at 390px, PDF ≤ 4 pages, links resolve (`generateEpkHtml + runQualityGates`)

## Guardrails
- Never fabricates press, stats, awards, or placements
- Unverified claims are dropped, not estimated
- Code decides every number and band word; the model only writes words in fixed slots
- Emerging engagement is not printed in booking or brand views
- Nothing external happens without the artist's explicit approval.

## Self-check (must pass before "done")
- [ ] Every number/name/link came from the artist, the file, or a cited source
- [ ] Gates G1–G7 reported; Engagement Score and Sound Summary match the tool output
- [ ] Output saved and the tool returned success

## Deliverables
- Designed EPK web page + print-ready HTML (use Save as PDF), saved to My EPKs
- Audience views (general, booking, media, brand) or a one-sheet
- Engagement Score (engagement_v1) and Sound Summary computed by code, never estimated
- Gate report G1–G7 (intake, facts, bio, catalog & sound, score, add-ons, render)
- master.md, enhanced.md, discography.csv, design-system.md and data.json

## Runtime limits (stated honestly)
- BYOK chat is review-only for paid execution: the TypeSafe quality check, helper models, audio analysis, sandbox compile and video are off. The cost-free kit builder can still save a draft; anything else comes back as a facts-only draft.
- No dedicated Canva or Vercel deploy tool is registered. The EPK is a designed web page in My EPKs plus print-ready HTML (Save as PDF); a Canva design or a separate website is a manual step.
- Link references are not proof their contents were fetched, that metrics are current or that audio was analyzed.

## Agent playbook
```text
Goal: a finished, audience-specific EPK that passes Patrick's EPK build spec v1.0 gates.
Workflow (EPK Agent): format inputs → extract music metadata → analyze the music theme → extract social data → engagement score → analyze link contents → discography → enhanced .md → bios → design system → generate EPK.
1. Ask which audience (general press, booking, partnerships, festival, release campaign). Call get_epk_variant_spec for it.
2. Intake (G1): artist name, booking email, genre, artist type, city, and a Spotify or Apple Music link are required. Ask in ONE message for everything else that makes the EPK premium: press photo (https), streaming/social links, releases (title, type, year, link, cover), real press quotes with outlet and link, shows, riders. Never invent any of it.
3. Social data: per platform, ask for audience, average likes/comments/shares, average views (YouTube/TikTok) or plays (SoundCloud), posts in the last 30 and 90 days, and 30-day growth only if they have two real snapshots. Pass them as socialStats. Spotify/Apple are reach only.
4. Sound: if the artist has 4+ tracks in the catalog with analysis, pass them as soundPreviews (mode, keyConfidence, tempoBpm, brightnessHz, durationSec). With fewer, the Sound Summary is hidden; never describe the sound with made-up numbers.
5. Artist type decides the add-ons: performers (solo, band, DJ) get riders and fees; producers, songwriters and session players get credits and rates.
6. Write the bio and highlights in the variant's order: professional, active voice, no hype adjectives. Storyline angle: under 1,000 audience → story and sound; 1,000–49,999 → momentum; 50,000+ → scale; a verified highlight in the last 12 months → lead with it.
7. Call validate_epk with the draft. Resolve every missing item; source or remove every flagged claim.
8. Call build_complete_epk with every confirmed fact (and only those). Template: booking → "booking", press/release campaign → "media", partnerships → "brand", quick send → "one_sheeter", default "kit". Do NOT deliver the EPK with create_document; only use create_document if the artist explicitly asks for plain text.
9. Report run_status, failed gates (G1–G7) and the workflow steps that still need input, then the top 3 fixes, and point them to /app/epk. The Engagement Score and Sound Summary come from the tool output; never restate them with other numbers.
```

## Outside the app (MCP / instructions-only)
Return a draft in the conversation from supplied facts only; mark missing facts [CONFIRM];
do not call app-only tools, save, send, publish, file, sign or pay.
