---
name: epk-builder
description: "EPK Builder — builds booking-ready Electronic Press Kits (standalone HTML + 3-page PDF + master/enhanced markdown + discography CSV) for musicians, producers, DJs, bands and creators, using One Must Act (Jev) principles. Use any time someone asks to create, build, refresh or review an EPK, press kit, one-sheet, media kit or booking package, or gives artist links and wants something to pitch venues, labels, press or brands."
version: 3.0.0
portable: true
---

# EPK Builder (One Must Act edition)

Portable skill. Works in Claude Code, Claude Desktop, Cursor, Codex, Vercel AI SDK
agents and custom harnesses. Merges the **EPK Agent** and **EPK Generator** skills
with the **One Must Act / Jev** operating principles.

Reference implementation (Artispreneur): `lib/epk/epk-builder-engine.ts`
· API `POST /api/epk/build` · chat tool `build_complete_epk`
· design examples `agents/references/epk/examples/`.

---

## 1. Operating principles (Jev / One Must Act)

```
0      = the artist's real situation today (audited, not imagined)
1      = a whole, shareable kit: name + genre + real email, press photo,
         latest release, a place to listen, a real bio
2–99   = multipliers added on purpose: stats, press quotes, shows, rider,
         discography depth, engagement data, collaborations, second photo
100    = ready for this kit's audience (booking: shows + rider; media: a real
         quote; brand: engagement data; general: quote or shows) and ≥ 90/100
```

- **You cannot multiply a fraction.** Until the kit is a 1, only ask for foundation
  items. Don't polish stats or design while the press photo or a listen link is missing.
- **Read line by line.** Interpret the request and every input before acting. Don't skim.
- **Plan, then build one section at a time**, checking each before moving on. Review
  the whole kit at the end as a team (see §8).
- **For the developer and the first-time viewer.** Cheap to run, superior to look at.
  A booker decides in seconds whether a second look is coming.
- **Look good, feel good, be good.** No distractions, no excuses, no harm.
- **The user comes first, not the money.** An exceptional kit is what earns the bookings.
- **NPAO.** Always end with the next action, in priority order.

## 2. Truth rules (non-negotiable)

**Never:** fabricate press quotes, streams, followers, chart positions, certifications,
credits, collaborations or shows; use superlatives without evidence; leave placeholder
text visible; show "0 followers"; publish (deploy, public share) without the artist's OK.

**Always:** confirm stage name vs legal name; use the artist's real booking email
(never a placeholder); ask for a press photo if none; flag filler words (passionate,
talented, amazing, unique journey, delve, tapestry, game-changing, world-class);
keep each artist's data private; keep date of birth and phone out of the kit
unless the artist says otherwise; label music analysis as analysis.

## 3. Pipeline

| # | Step | Output |
|---|---|---|
| 1 | Collect (questionnaire §9, links, or chat) — never block on optional fields | raw inputs |
| 2 | Normalize & phase-gate: artist name, genre, valid email | `missing[]` or go |
| 3 | Extract music metadata (artist-confirmed or scraped with source URL) | discography rows |
| 4 | Analyze theme (genre, mood, influences — as analysis) | style summary |
| 5 | Social data + engagement score (§6) | score or "insufficient data" |
| 6 | Press: exact quote + outlet only; bare links listed as coverage | press list |
| 7 | Discography | table + CSV (formula-injection safe) |
| 8 | Compile | `master.md` → `enhanced.md` + build prompt |
| 9 | Bios: tagline, headline, short ≤ 50 w, standard, long, press pitch — facts only | bios |
| 10 | Design system (§7) | tokens + `design-system.md` |
| 11 | Render HTML (self-contained) + print stylesheet | `_epk.html`, `_epk.pdf` |
| 12 | QA gates + readiness score (§8) | `qa` report |
| 13 | Deliver: files, plain-language warnings, next 3 actions | handoff |

Scraping (when the harness allows it): Firecrawl → WebFetch/WebSearch → headless
browser → user-connected account → user-pasted numbers. Respect robots.txt. If a site
blocks automated reads, don't route around it — ask the artist to connect or paste.
Disambiguate common names with ≥ 2 matching signals (§10).

## 4. Choose the template

venues/agents → **booking** (shows + rider first) · press/blogs → **media** (press first)
· brands/sync → **brand** (audience/engagement section) · quick send → **one_sheeter**
(compact, no ticker) · default → **general**.

## 5. Section order (general)

nav → ticker (verifiable milestones only, ≥ 3 items or omit) → hero (full-bleed B&W
photo or accent gradient, name, genre kicker, one-sentence tagline, "Listen to the
music" + "Book [Artist]") → stats (2–4 verifiable facts or omit) → bio (photo + headline
+ paragraphs + chips) → featured releases (newest + strongest projects, 3-up) →
discography → popular tracks → credits → press (real quotes) → shows → rider →
listen & follow tiles → fact sheet with monogram (light kits; inline beside the bio
when there is no artist photo) → booking band ("Book [Artist]", one-line instruction,
what-to-include row: live shows / production / features / press & brands, email) → footer.

Quality floor: the Pat Dia reference EPKs (`agents/references/epk/examples/pat-dia-bar/`).
Match or beat them: real cover art on featured cards, stats derived from the catalog,
a 3–4 paragraph factual bio ending in a catalog tie-back, 3 Letter pages with no
half-empty last page.

Missing sections are omitted, never padded. Leave HTML comments:
`<!-- PRESS QUOTES: add when available -->`, `<!-- SHOWS: add when available -->`.

## 6. Engagement score (transparent)

Per platform: rate = (avg likes + comments + shares per recent post) ÷ followers.
Platform score = 80 % engagement (6 % = 100) + 20 % cadence (12 posts/30 days = 100).
Overall = mean. Fewer than 2 platforms with data → "insufficient data": keep it in
`enhanced.md`, leave it out of the kit. Show the inputs next to the score.

## 7. Design system (tokens only — no hardcoded values in components)

Color: `--c-ink #0b0b0c`, `--c-ink-2 #151517`, `--c-paper #f4efe6`, `--c-body #d8d3c8`,
`--c-muted #9a958b`, `--c-line rgba(255,255,255,.12)`, `--c-accent` (general #FFC61A,
booking #38BDF8, media #F59E0B, brand #C084FC, one-sheet #FB7185; a custom brand
accent only if ≥ 3:1 on ink), `--c-on-accent` (whichever of #111/#fff contrasts more).
Type: display `clamp(64px,13vw,170px)` 900 uppercase; pull `clamp(24px,3vw,34px)`; lead
`clamp(18px,2.4vw,26px)` 300; stat 54px 900; body 16.5px; micro 12px; kicker tracking .32em.
Space (4-pt): 4 8 12 16 24 32 48 72 96. Radius 2/4/pill. Motion .2s/.3s, ticker 38s,
all off under `prefers-reduced-motion`.
Components with default/hover/focus-visible/active: nav, ticker, hero, stat, bio,
chip, release card, discography row, credit, quote, show row, rider, link tile,
buttons (primary/outline/dark), booking band, footer.
Print: Letter, `@page{margin:0}`, `print-color-adjust:exact`, ticker static, no breaks
inside cards/quotes/small sections, **3 pages**: p1 hero + stats + bio; p2 music + press;
p3 links + booking. No lazy-loaded images (they won't print).

**Design examples:** before designing a new look, read the example library
(`agents/references/epk/examples/index.json` + each `notes.md`). Borrow patterns,
never copy another artist's content. Add good new examples there over time.

## 8. QA gates, readiness and team review

**Hard gates (must pass):** name/genre/real email present · zero placeholders
(`{{…}}`, `__X__`, `[CONFIRM…]`, empty `undefined/null`) · no zero-audience numbers ·
alt text on every image · text escaped, https-only links · skip link, `lang`, meta
description, OG tags · reduced-motion + print stylesheets · accent ≥ 3:1, text on
accent ≥ 4.5:1 · no horizontal scroll at 390 px · PDF ≤ 3 pages, every page inspected.

**Readiness (One Must Act):** foundation = 5 items × 10 pts. Multipliers add up to
50 pts, weighted by template, and **count only once the foundation is whole**.
Tier: ≥ 90 Label-Grade · ≥ 75 Professional · ≥ 55 Adequate · ≥ 30 Needs Work · else Not Ready.
Next actions = missing foundation items first, then highest-weight multipliers (max 3).

**Team review (run at the end, in parallel if the harness has sub-agents):**
UX copy (CTAs start with a verb, one fact first per section, cards ≤ 2 sentences,
same term for the same thing) · Design system (tokens, states, contrast) · Facts
(every number/claim traces to a source in `master.md`) · Accessibility · Print/PDF ·
Security (escaping, links, private data). Fix, re-render, re-inspect.

## 9. Questionnaire

Artist name · legal name · current city · hometown · main / additional genres ·
roles (Vocalist/Singer, Producer, Engineer, Emcee/Rapper, Songwriter, Instrumentalist,
DJ) · year started · P.R.O. · influences · music theme · identity (one line) ·
collaborations · performances · releases (title, type, date, label, credits, link, cover) ·
popular tracks · press quotes (exact words + outlet + link) · press links · shows ·
Spotify / Apple Music / YouTube / SoundCloud / Pandora / Suno · Instagram / TikTok /
X / Facebook / website · follower counts + recent-post averages (optional) · bio notes ·
manager · label · booking email · phone (private) · technical / performance /
hospitality rider · press photo (https) · second photo · brand accent color.

## 10. Edge cases

- **Only a name + links:** don't block — extract first, then ask only for what's missing.
- **Common name:** confirm with ≥ 2 signals (legal name, release titles, label, city, a link).
- **No photo:** accent-gradient hero; flag it as action #1.
- **New artist:** lead with story and sound; drop stats; expand About.
- **Conflicting info:** name the specific conflict and ask which is right.
- **Platform shows 0 listeners/followers:** treat as a scrape artifact; omit.
- **No LLM available:** build from the artist's own words; say the bio wasn't rewritten.

## 11. Delivery

Files: `{slug}_{id8}_epk.html` · `_epk.pdf` · `_master.md` · `_enhanced.md` ·
`_discography.csv` · `_design-system.md` · `_data.json`.
Tell the artist, in plain words: readiness stage + score, the top 3 next actions, every
QA warning, and every assumption (photo rights, private phone). Deploying or sharing
publicly happens only after they say yes.

## 12. Harness wiring (for any agent framework)

```
agents/epk-builder/        role, permissions, memory namespace
skills/epk-builder/        this file
tools/                     scrape, render-pdf, storage, deploy (approval-gated)
functions/                 normalize, discography-csv, engagement-score, readiness
knowledge/epk/examples/    design example library
instructions/              truth rules (§2) in the system prompt
tests/                     engine unit tests + browser render check
```

Approval gates: deploy/publish, public share links, emailing anyone, spending money,
reading a connected private account.

*EPK Builder v3.0 · One Must Act edition · built on the ROSTR framework (PAL · JTBD · RAG DAL · NPAO) · Artispreneur · MIT*
