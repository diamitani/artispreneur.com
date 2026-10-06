# Section contract and views

The **structure is fixed**: sections, order, ids and class names. A theme may change only the look.
`scripts/render.py` implements this contract, and `test_agent.py` checks that two themes produce the same
structure. Hand-builders: copy the markup patterns below into `assets/template/epk-template.html`.

## Page shell

`<html lang>` · meta description · og:title/description · skip link · `.draft` (preview runs only) ·
`.viewbar` (combined HTML only) · `<main class="views">` with one `<article class="view" id="view-{view}">`
per requested view · footer. The view switcher is CSS-only (`:target` + `:has`). The General view (or
the first requested) is the default. No JavaScript in kits.

## Section order inside every view

| # | Section | Id | Class / markup | Shown when |
|---|---|---|---|---|
| 1 | Nav | — | `nav.nav` > `.nav__name` + `ul.nav__links` (About, Music, Listen, Booking) | always |
| 2 | Hero | — | `header.hero` > `.hero__body` (kicker `.label--accent`, `h1.hero__name` with last word in `<em>`, `.hero__tag` = tagline, `.btn-row` primary + outline) + `.hero__media img` | always; `.hero--type` without a landscape photo |
| 3 | Stats strip | — | `.stats` > `.stat` > `b.stat__value[data-fact]` + `.stat__label` | ≥ 1 sourced stat (max 4) |
| 4 | About | `{v}-about` | `.about` > `.about__text` (`p.pull` = first sentence, then paragraphs S1–S2 / S3–S4 / S5–S6) + portrait or chips | audited bio exists |
| 5 | Press (Media only, first) | `{v}-press` | `.quotes` > `blockquote.quote` | Media view with quotes |
| 6 | Music | `{v}-music` | `.keep` (label + h2 + `.cards` with 3 `article.card`) + `.cols` (Singles `ul.list`, Popular, Credits) | ≥ 1 release |
| 7 | Sound Summary™ | `{v}-sound` | `.soundpanel` > label + `.soundpanel__line` + `.bandchips` (Mood, Tempo, Texture, Length) [+ `table.table` in Media] + method note | G4 shown (≥ 4 previews) |
| 8 | Press | `{v}-press` | as above | other views, if quotes exist |
| 9 | Listen & follow | `{v}-listen` | `.tiles` > `a.tile` (name, handle, stat) | ≥ 1 link |
| 10 | Audience | `{v}-audience` | `.scorecard` > `svg.ring` + tier label + fixed sentence + strongest line | Booking/Brand, score ≥ 25 |
| 11 | Live | `{v}-live` | `.facts` (set lengths, shows 12 mo, largest crowd, regions) + venues/highlights list + video link | Booking, with answers |
| 12 | Technical rider | `{v}-rider` | `.facts` rider rows + `.download` (stage plot, input list) | Booking, rider complete |
| 13 | Booking terms | `{v}-terms` | `ul.terms` (fee lines or "Fee range available on request.", travel terms, hospitality) | Booking, fees module complete |
| 14 | Credits & services | `{v}-services` | `ul.terms` (services, rates if opted in for Brand) | Brand/General, with services |
| 15 | Booking & contact | `{v}-book` | `.booking` > label, `.booking__title`, text (what to send), red `Email {artist}`, team | always |
| 16 | Footer | — | `© {year} {artist}` + logo + "Built with Artispreneur · Art Means Business." | always |

Sections with nothing to show are omitted and leave an HTML comment (`<!-- PRESS QUOTES: add when
available -->`). They are never padded.

## View matrix (`config/epk.v1.json → view_matrix`)

| | Booking | Media | Brand Partnership | General |
|---|---|---|---|---|
| Bio | standard | long | standard | standard |
| Sound | one-liner | one-liner + table | one-liner | one-liner |
| Audience score | yes | no | yes | no |
| Live & rider & terms | yes | no | no | no |
| Fees / rates | fees if opted in | no | rates if opted in | no |
| Press | if any | yes, first | if any | if any |
| Credits & services | no | no | yes | yes |
| Primary button | Book {artist} | Request interview | Work with {artist} | Listen to the music |
| Booking band title | Book {artist} | Interview {artist} | Work with {artist} | Contact {artist} |
| What to send | date, city, venue capacity, budget | outlet, angle, deadline | brand, idea, budget | what you have in mind |

## Print

Letter, `@page{margin:0}`, colours exact, Georgia/Arial (no web fonts in PDFs), cards/quotes/tiles and
small sections never split. Max 4 pages per view: `render.py` re-prints a view at fit level 1, then 2
(tighter spacing and type) when it runs long. The fit level is chosen deterministically from the page count.
