# Signal (EPK Design System v2) — design notes

Source: the founder's hand-tuned EPK template (2026). Now the default render in `lib/epk/epk-builder-engine.ts`.

## What to borrow
- **One accent, used with discipline.** Kicker labels, stat numbers, ticker band, booking band, focus ring. Everything else is ink and paper.
- **Black-and-white photography** (`filter: grayscale(1)`) so any artist photo looks consistent with the accent.
- **The name is the logo.** Display size `clamp(64px, 13vw, 170px)`, weight 900, uppercase, last word in the accent.
- **Ticker of verifiable milestones** — credits, release dates, platforms, city. Never hype.
- **Stats only from facts** (release count, start year, track count, platforms).
- **Cards: art → meta → title → ≤2 sentences → one action link.**
- **Booking band** in full accent color with one dark button and a sentence saying what to include (date, city, budget).
- **Tokens for everything** (`--c-*`, `--fs-*`, `--s1…s9`, `--r-*`, `--t-*`); components never hardcode values.
- **Print stylesheet** lands on 3 Letter pages: p1 hero + stats + bio, p2 music + press, p3 links + booking.

## Known limits (next examples should improve)
- Only one typeface family (Helvetica). A serif or condensed display option would add range.
- No embedded audio/video players (links only).
- No gallery section for multiple press photos.
- Light-mode variant not designed yet.
