# Pat Dia reference EPKs: the quality floor

Two 3-page PDF EPKs for Pat Dia (Patrick Diamitani) that the founder set as the minimum
bar: every EPK the builder ships must match or beat them, never fall below.
A = "Built with Artispreneur" (270 KB, art placeholders). B = "Generated with EPK Agent"
(2.3 MB, real artwork). The PDFs are not stored here; this is their structure.
Booking contact in the originals is a personal address: use `booking@example.com` in any
fixture or doc.

## Structure (in order)
**Page 1, cover**
- Ticker strip, letter-spaced caps: credit line ★ "Go West Young Man" — Mar 2024 ★ ...
- Eyebrow `ELECTRONIC PRESS KIT · HIP-HOP / LO-FI / ALTERNATIVE`
- Huge name `PAT DIA`, one-line positioning tagline ("...built from the beat up.")
- CTAs: Listen to the music / Book Pat Dia. Meta: Based in Chicago · Since 2017 · Latest Go West Young Man (2024)
- Stat row (4): 10 releases / 2017 releasing music since / 10 tracks on "Too Original" / 4 streaming platforms
- About: pull line "An artist who builds the record from the beat up." + 3 factual paragraphs
- Fact sheet (A): Based in / Genre / Role / Active since / Label / Booking, monogram "PD"

**Page 2, music**
- 3 featured release cards: eyebrow (LATEST · SINGLE · 2024), title, factual blurb, platform CTA
  (Watch on YouTube → / Listen on Apple Music → / Play on Spotify →). B uses real cover art.
- Discography table (title · Single · year), popular-track chips (5), credits block

**Page 3, reach and booking**
- Listen & follow: Spotify, Apple Music, YouTube, SoundCloud with handles
- Booking & contact: "BOOK PAT DIA" + "For shows, features and production work, email with the date, city and budget." + email
- Footer: © year Pat Dia / Patrick Diamitani · Electronic Press Kit · Built with Artispreneur

## What to borrow
- A: the fact sheet and the explicit booking instructions.
- B: real cover art and photos, and the richer bio voice that ends on a thematic tie-back.
- Both: ticker, stat row, featured cards with platform CTAs, discography, chips, credits,
  listen & follow, footer. Stats derived from the catalog, never estimated.

## What to avoid
- Initials-only art tiles when real covers exist (A).
- A half-empty final page.
- Any number, quote or show that is not in the intake.

## Best for
general, booking, media, brand.

## How the engine meets it (2026-11-30)
`lib/epk/epk-builder-engine.ts`: real cover art on cards, catalog-derived stats, long bio
gets a catalog tie-back paragraph (`catalogTieBack`), fact sheet strip with monogram on
page 3 (inline beside the bio when there is no artist photo), booking band with a
what-to-include row. Sample: `npm run epk:build -- content/epk/pat-dia/intake.json`.
