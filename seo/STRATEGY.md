# SEO Strategy — Artispreneur (lives in this SEO folder; mirrored to /seo at repo root by the sprint)
Part of WS8, Artispreneur sprint 2026-10-23. Full build spec: ../CONTENT-SEO-SPEC-2026-10-23.md. AEO companion: AEO-STRATEGY.md in this folder.

## Folder contents (repo /seo holds the same set plus machine assets)
- STRATEGY.md — this file: the search strategy and rules.
- AEO-STRATEGY.md — answer-engine strategy (Grok/ChatGPT/Perplexity citations).
- LINKING-GRAPH.md — hub-and-spoke internal linking rules (WS8F deliverable).
- LINKABLE-ASSETS.md — backlink asset inventory + staged outreach targets (no sends).
- CITATION-TRACKER.md — AEO baseline + monthly citation/referral log.
- CONTENT-PIPELINE.md — brief -> draft -> Patrick-voice pass -> publish -> internal-link pass.
- llms.txt.draft — crawler map for the site root (deployed by WS8).
- schema/ — validated schema templates per surface (directory, course, article, news, FAQ).

## North star
Organic + answer-engine traffic is the owned engine that takes Artispreneur from 59 visits/day toward the 208-667/day the 1,000-paid goal requires. Every indexable page must (a) answer one real search intent, (b) carry unique value, (c) link up to a hub, across to a sibling, and down to exactly one money surface.

## Pillars (from the WS8 spec)
1. Directory SEO: category hubs + unique-value entity pages over the 53,612-contact directory; thin pages ship noindexed.
2. Course SEO: article-style course pages (video top, readable content under), Course schema, lesson spokes.
3. Blog/articles: original lane (data stories, skill how-tos, spotlights) + aggregated lane (original commentary only, attribution, canonical discipline).
4. Daily News in-site: one canonical home per article, edition/article/archive pages, conversion wiring + newsletter capture on every article.
5. Ads on content only: house ads first, sponsorship/affiliate/display dormant-flagged until Patrick provides IDs.
6. Technical: segmented sitemaps per surface, canonicals, unique meta, schema validated in QA, CWV budget, indexation report per release.

## Rules that do not bend
- Counts and prices come from canonical code sources only (lib/directory-stats.ts, lib/products.ts).
- No doorway/thin programmatic pages; no republished third-party full text; no invented numbers.
- Every content batch ships with its internal-link pass done, not promised.
- Indexation is reported honestly per release: built / in sitemap / noindexed and why.
