# Design system: Artispreneur kit theme (official) + how themes work

A theme is two files: `assets/themes/<name>.css` (tokens + look-only overrides) and `<name>.json`
(palette, contrast pairs, fonts, logo). `base.css` holds every component rule and uses only `var(--c-*)`
tokens, so **no colour value lives outside a theme**. Gate G7 rejects any hex value not in the active
theme's `palette`.

## Official theme `artispreneur` (default for every kit)

| Token | Value | Use |
|---|---|---|
| `--ap-red` | #C0272D | primary button (one per screen), hero name accent, section labels, score tier label |
| `--ap-gold` | #F5C100 | borders, dividers, score ring, stat underlines, laurel motif |
| `--ap-white` | #FFFFFF | page background |
| `--ap-ink` | #1A1A1A | body text, H1, H2, booking band background |
| `--ap-gray` | #4A4A4A | secondary text, captions, labels |
| `--ap-parchment` | #F9F6EF | cards, alternating sections, link tiles |
| `--ap-gold-tint` | #FFF8D6 | pull quotes, Sound Summary™ panel, callouts |
| `--font-display` | Playfair Display (web) / Georgia (PDF) | hero, H1, H2, pull quotes, score |
| `--font` | Inter (web) / Arial (PDF) | body, labels, buttons, nav |

**Type:** display 48 px · H1 36 · H2 28 · H3 22 · body 16 · label 12 caps with 0.08em tracking.
**Space:** 4-pt scale `--s1…--s9` (4, 8, 12, 16, 24, 32, 48, 72, 96). **Shape:** 8 px card radius,
1 px gold borders, 2 px red focus ring. **Motion:** 0.2 s, off under `prefers-reduced-motion`.

**Hard rules:** no red text on gold · no gradients, glows or neon · red on one primary action per
screen · the logo is never altered and keeps 1× its height of clear space · the artist's photo and
cover art bring their own colour; the frame stays Artispreneur.

**Contrast (checked by G7):** ink on white 17.4:1 · gray on white 8.86:1 · gray on parchment 8.21:1 ·
ink on gold tint 16.29:1 · white on red 5.88:1 · white on ink 17.4:1 · red on white 5.88:1 · red on
parchment 5.45:1. Gold is used only for non-text marks.

## Section look (official theme)

| Section | Treatment |
|---|---|
| Nav | white, gold 1 px bottom rule, sticky |
| Hero | name in Playfair 48 px with the last word in red, red caps kicker, tagline in ink, red primary + outline secondary; photo right 60% |
| Stats strip | Playfair numbers, gold underline, caps labels; 4 in a row, 2×2 on phones |
| About | parchment band; first sentence as a pull quote on gold tint; portrait with gold border |
| Music | white cards with gold border, square cover art |
| Sound Summary™ | gold-tint panel, one-liner in Playfair, 4 band chips with gold outline, "SOUND SUMMARY™" caps label |
| Listen & follow | parchment tiles: name, handle, stat line |
| Audience | gold ring with the score in Playfair, tier in red caps, fixed sentence |
| Live, rider | parchment band; rider as gold-bordered cards + download card |
| Credits & services | white, gold row dividers |
| Booking & contact | ink background, white text, red "Email {artist}" button |
| Footer | "Built with Artispreneur · Art Means Business." + small logo |

## Alternate themes

`noir` (dark, black-and-white photography, one bold accent: the EPK design system v2 look) is included
to prove that design can change while structure can't. To add a theme: copy `artispreneur.css`/`.json`,
change token values and look-only overrides, list every hex in `palette`, add `contrast_pairs`, and run
`python scripts/test_agent.py`. Kits sent under the Artispreneur name use the official theme.
