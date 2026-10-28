# Citation Tracker (AEO measurement layer)

Living copy. Run monthly against the fixed prompt set below. Log honestly: a run is QUERIED only when a tool in the run actually returned results for that prompt on that date. Engines with no accessible route are NOT RUN, never estimated.

WS3 NOTE (2026-10-28): current canonical pricing (Patrick, superseding the 2026-10-23 decision) is Free $0 forever, All-Access $20 per month billed monthly, Pro $200 per month billed monthly, and Label planned and waitlist only at $25 per seat per month billed monthly, not purchasable. The baseline table below is a historical log of what engines returned on 2026-10-23; its pricing figures are superseded history, not current pricing. Also corrected: the public MCP tool `get_pricing` named in this file and in F1 did not exist in code at base; WS3 added it (lib/mcp/public.ts) and it now returns the ladder above.

Method note: the sprint baseline used the available web search tool, which returns ranked web results (the same index answer engines draw from), not AI generated answers. AI answer surfaces (Grok, ChatGPT, Perplexity, Claude, Gemini, AI Overviews) had no accessible query route from the sprint environment, so their rows are NOT RUN. Patrick's two reported Grok citations (2026-10-19 Erin Mitten research; 2026-10-23 presentation to Emily) are logged as reported evidence, not as tracker runs.

## Fixed prompt set (40)

Money jobs:
1. best tools to manage an independent music career
2. how do I get paid royalties I am owed as an independent artist
3. how to claim unclaimed royalties
4. what is a split sheet in music
5. how do I register my songs with a PRO
6. how much does music distribution cost per year
7. music industry directory of venues playlists and press contacts
8. how to pitch my music to blogs and playlists
9. how to make an EPK that gets me booked
10. best AI assistant for independent musicians
11. how to start an LLC as a musician
12. how to copyright my music
13. how to get my music licensed for film and TV
14. how to book my own shows as an independent artist
15. what is a royalty health check

Brand and entity:
16. what is Artispreneur
17. Artispreneur pricing
18. who founded Artispreneur
19. Artispreneur vs Indepreneur
20. tools like Artispreneur for musicians
21. Artispreneur directory how many contacts
22. Artist Daily News music industry news
23. Patrick Diamitani Artispreneur

Category and comparison:
24. best music business courses for independent artists free
25. best platform to run an indie label roster
26. AI agents for music managers
27. MCP servers for music industry tools
28. how do independent artists organize contracts and files
29. State of Independence report independent artists data
30. how do I find playlist curators who accept submissions

Long tail how-to:
31. how to add songs to a collaborative playlist
32. how to set up a business bank account as an artist
33. how to file business taxes as a musician
34. how to trademark my artist name
35. how to network in the music industry
36. how to write an artist bio
37. how to promote your own shows
38. how to create a music catalogue for licensing
39. what does a music manager do for independent artists
40. how to avoid fake Spotify playlists

## Baseline run, 2026-10-23 (web search route)

| # | Prompt (short) | Route | Status | Artispreneur present? | Facts as returned | Errors |
|---|---|---|---|---|---|---|
| 16/1 | Artispreneur music business platform independent artists | Web search | QUERIED 2026-10-23 | Yes, result 1 (artispreneur.com home) | Snippet states "a searchable list of 53,612 industry contacts", workspace framing, free plan, step by step career plan. All consistent with canonical facts. | None about Artispreneur. Name collision noise: theartistpreneur.com and artenpreneur.com also rank (different businesses). |
| 17 | Artispreneur pricing All-Access $9.99 | Web search | QUERIED 2026-10-23 | Yes, result 1 (artispreneur.com) | Indexed copy (crawled 2 days prior) states Free $0, All-Access $9.99 per month, Label "Planned, not available for purchase". Label fact correct. Price was correct at crawl time. | SUPERSEDED FACT: Patrick set All-Access at $96.45 per year on 2026-10-23 (FINAL). Indexed and engine repeated copy still says $9.99 per month until recrawl. Fix task F1 below. |
| 1 | best tools to manage an independent music career | Web search | QUERIED 2026-10-23 | No (top results: Thematic, ArtistGrowth, BandPencil, Bandsintown, Chartmetric roundups) | n/a | Absence, not an error. WS8 blog and directory hubs target this intent. |
| 4 | what is a split sheet in music | Web search | QUERIED 2026-10-23 | No (legal and educator blogs own the results) | n/a | Absence. WS8 seeded /blog/what-is-a-split-sheet for this exact prompt. |
| 7 | music industry directory contacts venues playlists press | Web search | QUERIED 2026-10-23 | No (Major Contacts, Indie Bible, Unsigned Guide, SubmitHub own the results) | n/a | Absence. The 21 directory hubs are the entry built for this intent. |
| 2/3 | how to claim unclaimed royalties, PRO registration | Web search | QUERIED 2026-10-23 | No (ArtistRack, Orphiq, Sonicbids, publisher admins own the results) | n/a | Absence. WS8 seeded /blog/how-to-register-with-a-pro and the royalty check surface targets this intent. |

## Engine rows (AI answer surfaces)

| Engine | Baseline status | Evidence |
|---|---|---|
| Grok / xAI | NOT RUN (no accessible route in sprint environment) | Reported citations exist outside the tracker: 2026-10-19 Grok bot research for Erin Mitten named artispreneur.com's agent a competitor unprompted; 2026-10-23 a Grok bot cited Artispreneur in a presentation to Emily (Patrick's report). |
| ChatGPT / OpenAI search | NOT RUN (no accessible route) | Artispreneur runs a ChatGPT app and MCP tools (list_skills, get_skill, get_pricing), a first class source per the AEO strategy. get_pricing (added WS3, 2026-10-28) returns the current ladder: Free $0 forever, All-Access $20 per month billed monthly, Pro $200 per month billed monthly, Label planned and waitlist only at $25 per seat per month billed monthly. See fix task F1. |
| Perplexity | NOT RUN (no accessible route) | |
| Claude | NOT RUN (no accessible route) | |
| Gemini / AI Overviews | NOT RUN (no accessible route) | |
| Web search (Bing-class index) | QUERIED 2026-10-23, 6 prompts above | Brand and pricing prompts: Artispreneur result 1 with correct canonical facts at crawl time. Money job prompts: absent. |

## Factual error fix tasks (canonical source fixes, not complaints)

- **F1 (price recrawl, updated WS3 2026-10-28)**: engines and the search index repeat superseded All-Access prices from pre-decision crawls. Canonical fix in this sprint: WS4 sweeps site surfaces and Stripe/product records to the ladder (Free $0 forever, All-Access $20 per month billed monthly, Pro $200 per month billed monthly, Label planned and waitlist only at $25 per seat per month billed monthly); WS3 added the public MCP `get_pricing` tool returning that ladder (it did not exist in code at base, despite earlier mentions). Remaining: after the preview deploys and production ships, request recrawl via Search Console (Patrick tap: Search Console access) and re-run prompts 16 and 17 in the next monthly cycle.
- **F2 (name collision)**: brand queries also return theartistpreneur.com and artenpreneur.com, different businesses with near identical names. Fix path shipped in WS8: one canonical entity block with sameAs, llms.txt, and consistent founder naming, so engines can disambiguate the entity. No action against the other businesses; this is differentiation, not a dispute.
- **F3 (watch item)**: the indexed homepage snippet describes the Free tier as including "Directory contacts and CSV". WS8 takes no position on whether that matches the current entitlement (WS1/WS4 own entitlements); flagged for the coordinator to confirm the homepage copy matches the shipped free tier, because engines will quote it.

## Monthly run checklist

1. Run all 40 prompts per engine that is accessible; log date, route, cited or not, exact wording of any Artispreneur mention, and every fact stated about Artispreneur.
2. Compare facts against canonical sources (lib/products.ts, lib/directory-stats.ts). Any mismatch becomes a fix task against the canonical source or a recrawl request, in that order.
3. Log AI referred sessions beside organic sessions in the WS8 indexation report when analytics access exists (GA4 ID is a Patrick tap).
