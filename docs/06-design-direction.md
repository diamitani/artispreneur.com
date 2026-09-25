# 06 — Design Direction

**Status: LOCKED 2026-09-14 — warm editorial (light background). Patrick's call.** Dark luxury stays a token-swap away.

## Option A — "Editorial" (default)

Warm, print-magazine, indie-label energy. The artist-career-as-craft feel.

| Token | Value |
|---|---|
| Background | `--color-paper: #F9F6EF` (parchment) |
| Primary / brand | `--color-brand: #C0272D` (editorial red) |
| Accent | `--color-gold: #F5C100` |
| Headings | Playfair Display (serif, confident) |
| Body / UI | DM Sans |

Vibe: record-store flyer meets business playbook. Approachable, trustworthy, a little rebellious.

## Option B — "Noir" (dark-luxury alternative)

Premium, late-night-studio, velvet-rope energy.

| Token | Value |
|---|---|
| Background | `--color-ink: #09090b` |
| Primary accent | `--color-gold: #c9a227` |
| Text | warm off-white |
| Headings | Playfair Display (serif reads luxe on dark) |
| Body / UI | DM Sans |

Vibe: backstage pass. Aspirational, high-ticket — pairs well with paid export and $29 EPK positioning.

## Why it's a safe call to defer

All tokens are CSS variables, so the theme is a swap, not a rewrite. Build components against the tokens (`--color-paper`, `--color-brand`, `--color-gold`, `--font-display`, `--font-sans`) and the decision can land late without rework.

## Recommendation for Patrick

Editorial (A) fits the "Art Means Business" tagline and the free-package wedge — warm and welcoming for artists at the start of their business journey. Noir (B) fits the paid end of the funnel. If he wants both: editorial for marketing surfaces, noir accents for the paid workspace — but pick one as the default first.

## Open questions for Patrick

1. Editorial (parchment) or Noir (dark) as the default theme?
2. Homepage hero copy — the doc sharpens his voice; final redline is his.
3. Directory pricing confirmed: browse free; contacts + CSV via All-Access ($9.99/mo) or one-time directory download ($19.99).
