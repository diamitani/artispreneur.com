# Internal Linking Graph (WS8F)

Living copy. Seed: goal files/SEO/. Rules every new page follows, then the graph itself.

## The rule (no exceptions)

Every indexable content page follows the hub rule:

1. **Up** to exactly one hub (its category, topic, or catalog parent).
2. **Across** to at least one sibling (same surface, related topic).
3. **Down** to exactly one money surface (a service, a course with a signup path, the directory with a signup path, the audit, or the royalty check). One, not three. Multiple competing CTAs dilute the one conversion the page exists to produce.

Plus: breadcrumbs on every template (visible and BreadcrumbList schema), and the newsletter block on blog and daily articles (owned audience capture, the number one monetization lane).

## Hubs

| Hub | URL | Children |
|---|---|---|
| Directory | /directory | 9 category hubs, 6 genre hubs, 6 city hubs |
| Academy | /academy | 17 course pages |
| Blog | /blog | 3 category hubs, every article |
| Daily News | /daily | 6 topic lanes, archive, every article |
| Resources | /resources (WS5) | free tools, MCP connect, router catalog |

## Graph (edges shipped in this sprint)

- /directory -> all 21 hubs (nav grid on the directory index) and each hub -> /directory browse (filtered where a category filter exists)
- Hub -> one service (money), one Academy course, 4 sibling hubs, blog index via breadcrumb root
- Course page -> /academy (up), related courses (across), linked service where one exists in lib/content.ts SERVICES.courseSlug (down), plus /learn/<slug> free lesson start and /signup
- Blog article -> /blog (up), its category hub (up), related articles rail (across), exactly one money surface + one course + one directory hub (the course and directory links are supporting, the money CTA is the styled conversion block)
- Daily article -> /daily (up), its topic lane (up), related stories (across), one directory hub + one skill/service + one course CTA (conversion wiring), newsletter block
- Daily edition -> all articles, all topic lanes, archive
- Blog and daily indexes -> RSS (/blog/feed.xml) and newsletter signup

## Money surfaces (the only allowed "down" targets)

- /services/<slug> (12 launch services)
- /academy/<slug> with the free lesson to /learn/<slug> to /signup path
- /directory and /directory/category/<slug> with the sign-in for contacts path
- /audit (free artist audit)
- /royalty-check (free royalty check)
- /pricing (house ads only)

## Enforcement

- New templates in components/content and lib/blog, lib/daily carry the wiring in data (moneySurface, directory, skill, courseSlug fields are required by the TypeScript types, so a page cannot ship without them).
- Indexation rule: a page without its unique value block does not get indexed. Implemented as robots noindex on directory entity pages and empty daily topic lanes, and by excluding both from every sitemap.
