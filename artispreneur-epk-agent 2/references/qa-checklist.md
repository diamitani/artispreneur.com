# QA checklist (by hand or `scripts/qa_check.py`)

## Gates

| Gate | Check |
|---|---|
| G1 | required fields · Spotify or Apple artist link valid (and 200 when checked) · email confirmed |
| G2 | every fact has source + `fetched_at`; conflicts listed |
| G3 | bio lengths ±10% · tagline ≤ 15 · pitch ≤ 25 · every sentence cites facts · numbers equal facts · quotes are facts · dates "Mar 30, 2024" · no banned words, "!" or emoji |
| G4 | ≥ 1 release · Sound Summary™ only with ≥ 4 previews · stat values in the kit equal their facts |
| G5 | printed Engagement Score equals the recomputed score; < 2 platforms prints nothing |
| G6 | each required add-on module complete or skipped; fees/rates private unless opted in |
| G7 | 7 files exist and are non-empty · only theme hex tokens · contrast AA · 390 px no sideways scroll (each view) · ≤ 4 PDF pages per view · links return 200 (`--check-links`) |

## Content (Jev candidates)

Placeholders · banned words (except real titles) · zero-audience numbers · alt text on every image ·
images https or embedded · links https/mailto/in-page only · no scripts or inline handlers · `lang`,
meta description, og:title, skip link · reduced-motion and print CSS · footer text exact · buttons
start with a verb · no fees/rates/split note/phone/DOB leak · no secrets.

## Team review (after the checks; in parallel when the harness has sub-agents)

- **UX copy:** one fact leads each section; CTAs start with a verb and name the outcome; the same term for the same thing; cards ≤ 2 sentences.
- **Design system:** tokens only, focus states, one red primary per screen, no red on gold.
- **Facts:** every number and claim traces to `facts[]`.
- **Accessibility:** contrast, focus ring, alt text, heading order, reduced motion.
- **Print:** look at every PDF page (`--inspect` writes `inspect/pdf-{view}-N.png` and `mobile-{view}.png`).
- **Security/privacy:** escaping, links, private fields.

**Look before you deliver.** Passing checks is not the same as looking at the pages.
