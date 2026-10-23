# Content Pipeline (WS8C/D production system)

Living copy. The pipeline every content piece follows, the daily news sync plan, and the first-batch inventory beyond the seeded posts.

## The pipeline

1. **Brief**: one search intent or one news story, one target reader, one hub it links up to, one money surface it links down to, the answer block drafted first (40 to 60 words). No brief, no draft.
2. **Draft**: original lane writes from stockpiles and primary sources only. Aggregated lane writes an original summary and commentary, names the source, links the original, and never republishes third party text. Stats carry source and date on the page.
3. **Patrick voice pass**: Patrick (or a draft in his voice for his approval) checks the answer block and the commentary. Nothing publishes in his name without this pass. No em or en dashes in user facing copy.
4. **Publish**: template wiring verified: schema valid, canonical set, OG and Twitter cards, breadcrumbs, related rail, newsletter block, ad slot (house by default).
5. **Internal link pass**: in the same change, not a follow up. The new page links up, across, and down per LINKING-GRAPH.md, and at least one existing page links to it (its hub, minimum).
6. **Indexation check**: confirm the page is in the right segmented sitemap, fetch the sitemap, and log built / in sitemap / noindexed and why in the release indexation note.

## Daily News sync plan (WS8D)

- Current state shipped in the sprint: /daily is a typed in-repo content source (lib/daily/news.ts) seeded with adapted Artist Daily News items. The ADN repo (diamitani/artistdailynews) holds 2,768 ingested items in src/data/articles.json with source name, original URL, and published date per item, plus an unmerged daily-sync branch (adn/daily-sync, PR #3) in that repo.
- Next step (coordinator schedules, not in this sprint): port the daily-sync approach from ADN PR #3 to write new items into the artispreneur.com content source on a daily cadence, reusing the ADN ingest rather than building a second sync. Until that lands, new items are added by editing lib/daily/news.ts through this pipeline.
- Canonical home ruling: **artispreneur.com/daily is the ONE canonical home** for Artist Daily News articles going forward. artistdailynews.com should 301 redirect its article URLs to the matching /daily/<slug> URLs once the in-site catalog covers them, and any ADN page that stays live during transition must carry rel=canonical to the artispreneur.com URL. Never run both as indexable copies. The redirect itself is a production change on a separate repo and deploy: Patrick's tap, staged here, not executed in this sprint.
- Obituaries lane: defined as a topic (/daily/topic/obituaries), ships noindexed while empty, and indexes when restored ADN obituary coverage gives it real stories.

## First batch inventory (beyond the seeded posts)

Seeded in this sprint: 4 blog posts, 6 daily articles, 21 directory hubs, 17 upgraded course pages.

Next batch, from stockpiles that already exist (brief order):

1. **Skill how-tos, one per flagship skill** (each skill guide in the router catalog becomes one how-to article): EPK builder guide, artist bio guide, royalty readiness explainer, distribution readiness checklist. Source: lib/products.ts skill blurbs plus the skill guides themselves.
2. **Lesson spokes from the Academy** (WS8B hub and spoke): one supporting article per course drawn from data/lessons/*.md (17 guides exist), each linking back to its course page. First three: branding, copyright, LLC setup.
3. **State of Independence data stories**: one article per research pillar as desk research lands, every figure with source and date, feeding the quarterly report hub. No article ships with invented or uncited numbers.
4. **Artist Spotlight write-ups**: the Spotlight series becomes blog features with the artist's own facts only (no invented bios), linking to the directory and the artist's surfaces.
5. **Playbook guides**: Music Industry Playbook chapters become practical guides (royalty black box explainer, conversion research summary) with the playbook cited as the source on the page.
6. **Daily News weekly roundup**: a Friday roundup post that cites the week's daily items, designed as the linkable news asset other outlets and engines quote.
7. **Delaly exhibits with commentary**: exhibit pages as blog posts with Patrick's commentary, image led, linking to the print and lofi surfaces when he wires them.

## Standing rules

- Counts and prices come only from canonical code sources (lib/directory-stats.ts, lib/products.ts). When a canonical fact changes (as All-Access pricing did on 2026-10-23), sweep content surfaces in the same work session.
- A programmatic page without a unique value block ships noindexed. No exceptions for volume.
- Aggregated items: original commentary only, named source, link, canonical discipline. Copyright and duplicate content risk are the same rule stated twice.
