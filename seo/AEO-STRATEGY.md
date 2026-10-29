# AEO Strategy — Answer Engine Optimization (Grok, ChatGPT, Claude, Perplexity, Gemini, AI Overviews)

> CORRECTION BANNER (WS8, 2026-10-23; updated WS3, 2026-10-28): this file began as a verbatim copy of Patrick's goal-workspace seed. Pricing figures quoted in the seed text below are HISTORICAL and SUPERSEDED. Current canonical facts (Patrick, 2026-10-28, superseding the 2026-10-23 decision): Free is $0 forever; All-Access is $20 per month, billed monthly; Pro is $200 per month, billed monthly; Label is PLANNED and waitlist only at $25 per seat per month, billed monthly, not purchasable. The implementation status section at the end of this file is the living record.
>
> WS3 NOTE (2026-10-28): the public MCP tool `get_pricing` named in this file did not exist in code at base; WS3 added it to the public MCP server (lib/mcp/public.ts) and it now returns the ladder above. The historical narrative sentence under "Proof it already works" still quotes the pricing facts as they stood at that time; treat those figures as superseded history, not current pricing.
Part of WS8, Artispreneur sprint 2026-10-23. Companion: STRATEGY.md (SEO) in this folder + ../CONTENT-SEO-SPEC-2026-10-23.md.
Repo mirror: the sprint creates /seo at the artispreneur.com repo root holding these docs plus the machine assets (llms.txt draft, schema templates, citation tracker).

## Proof it already works (do not start from zero — amplify what exists)
- 2026-10-19: Grok-bot research surfaced artispreneur.com's agent as a named competitor in Erin Mitten's Label OS research, unprompted (her docs referenced it; Patrick confirmed on LinkedIn).
- 2026-10-23 (Patrick's report): a Grok bot cited Artispreneur in a presentation to Emily, on her computer, without Patrick saying anything — and it gets traffic.
- Why it worked: Artispreneur already has what answer engines consume — a live MCP server + ChatGPT app with clean tool/skill descriptions (list_skills, get_skill_guide, get_pricing), plugin packages across harnesses (Oct 19: 17 packages, 384 skills with distinctive frontmatter), consistent pricing facts ($9.99/mo All-Access, $99/yr, Label $99/seat), and a directory with a hard number (53,612 contacts).
- Lesson: engines cite entities they can PARSE and VERIFY. Every AEO move below makes a fact about Artispreneur easier to parse, easier to verify, and present in more than one trusted place at once.

## The AEO system (6 layers)
1. **Entity layer — one Artispreneur, everywhere identical**
   - Canonical entity block used verbatim across site, MCP, plugin manifests, LinkedIn, YouTube, Crunchbase-style profiles: name, founder (Patrick Diamitani), what it is ("agent harness and skill plugins that manage music-industry work, plus a workspace where artists organize their files" — his Oct 2 wording), category, pricing, directory size, location.
   - Organization + founder Person schema with sameAs links on the homepage and /resources; keep every number in the entity block sourced from a single canonical file (lib/products.ts / lib/directory-stats.ts) so engines never see conflicting facts (the F8 Label conflict is exactly the kind of inconsistency that kills citations — WS1 fixes it).
2. **Machine-readable surface layer**
   - /llms.txt (and llms-full.txt if warranted): curated map for crawlers — what Artispreneur is, the money jobs, canonical pages, pricing, MCP endpoint, contact. Draft ships in /seo, deployed at site root by WS8.
   - MCP server + plugin manifests kept live and current on every harness (WS5) — for answer engines these are first-class sources, not developer extras.
   - robots.txt posture decided explicitly: ALLOW the answer-engine crawlers (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Grok/xAI, Google-Extended) on public content surfaces; keep app/auth surfaces blocked. Recommendation in /seo with the reasoning; flipping it is Patrick's tap only if he disagrees.
   - Clean semantic HTML, answer-first page structure: every content page opens with a 40-60 word direct answer block before the depth (the paragraph engines lift).
3. **Citable facts layer — own the numbers engines need**
   - Original data is the citation magnet: State of Independence stats, directory count, royalty/black-box figures from the Music-Industry Playbook, conversion research. Each stat lives on one canonical page with source + date, in a table or stat card an engine can extract cleanly.
   - Definitions Artispreneur should OWN: short, quotable, consistent definitions for its category terms (artist agent harness, royalty health check, split sheet workflow) placed on /resources and glossary-style blog posts, phrased identically everywhere.
   - Pricing and product facts in tables, never only in images or JS widgets.
4. **Question layer — answer the exact questions artists ask engines**
   - Build the question corpus from real prompts: "how do I get paid royalties I am owed", "best tools to manage an indie music career", "what is a split sheet", "how much does distribution cost per year", plus competitor-comparison questions. Each question gets one canonical answer page (blog/news/resources) with the answer block, evidence, and one CTA.
   - FAQ schema only where the Q&A is genuinely on the page.
   - WS7 tie-in: the same question corpus seeds the NLP phrase detection — what artists ask Grok, they also type to Artie.
5. **Third-party corroboration layer (staged, no sends in sprint)**
   - Engines trust facts repeated by independent sources: YouTube (Patrick's channels), LinkedIn, podcast/show-notes pages, music blogs, resource lists, the Artist Spotlight coverage. WS8 stages the target + pitch inventory in /seo; outreach is Patrick's tap.
   - The Daily News (WS8D) doubles as corroboration: original reporting and roundups other sites and engines cite back.
6. **Measurement layer — citation tracking, not vibes**
   - Citation tracker in /seo: a fixed prompt set (30-50 questions across Grok, ChatGPT, Perplexity, Claude, Gemini) run monthly, logging whether Artispreneur is cited, in what words, with which facts, and what traffic/referral follows (referrer + landing data where visible).
   - Baseline run is a sprint deliverable: today's citation footprint documented before WS8 ships, so lift is measurable. Any factual error an engine repeats becomes a fix task against the canonical source (layer 1/3), not a complaint.
   - Success metric: growth in cited prompts + AI-referred sessions, reported beside organic search in the same WS8 indexation report.

## Guardrails
- Never publish conflicting facts to chase citations (that is what broke Label copy). One canonical source per fact.
- No cloaking, no hidden text, no content written only for bots that humans would not stand behind — Patrick's voice pass applies to answer blocks too.
- Aggregated news keeps WS8C discipline (original commentary, attribution, canonicals) — engines penalize the same duplication search does.
- Everything staged that leaves the site (profile edits, outreach, submissions) is Patrick's tap.

---

## Implementation status (WS8 sprint, 2026-10-23, repo /seo living copy)

### Robots.txt posture: DECIDED AND IMPLEMENTED in app/robots.ts
- Explicit ALLOW rules for GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-User, PerplexityBot, Perplexity-User, Google-Extended, GrokBot, and xAI on all public surfaces.
- The private paths stay disallowed for every crawler, exactly as before: /app/, /api/, /auth/, /go/.
- Reasoning: Artispreneur has already earned two unprompted Grok citations (Oct 19 and Oct 23). Answer engines cannot cite what they cannot crawl, and the public surfaces are marketing content whose whole job is to be quoted. Nothing behind auth is exposed by this posture; the disallow list is unchanged.
- robots.ts also lists all five sitemaps (main plus directory, courses, blog, news segments).

### Layer status
1. Entity layer: SHIPPED in code. lib/seo/site.ts builds the canonical Organization + founder Person JSON-LD from one place; components/content/EntitySchema.tsx renders it on every WS8 template (directory hubs, blog, daily, academy). Homepage wiring is a one-line coordinator integration task (add <EntitySchema /> to the homepage component), listed in the WS8 report. Canonical pricing in this layer was corrected 2026-10-28 (WS3): Free is $0 forever; All-Access is $20 per month, billed monthly; Pro is $200 per month, billed monthly; Label is PLANNED and waitlist only at $25 per seat per month, billed monthly.
2. Machine-readable surface: SHIPPED. /llms.txt live at public/llms.txt (draft copy: seo/llms.txt.draft). MCP endpoint https://www.artispreneur.com/mcp is stated in llms.txt and on /resources (WS5 owns the server itself).
3. Citable facts layer: PARTIAL. Directory count and pricing are stated from canonical code sources on the pages WS8 owns. State of Independence stats pages ship as the survey and desk research publish, with source + date on every figure (rule enforced in CONTENT-PIPELINE.md). Definitions (artist agent harness, royalty health check, split sheet workflow) are stated identically in llms.txt and the blog.
4. Question layer: STARTED. The citation tracker prompt set doubles as the question corpus; the seeded blog answers four of them (pitching, split sheet, PRO registration, State of Independence). FAQ schema is emitted only where the Q&A renders on the page (directory hubs, blog articles).
5. Third-party corroboration: STAGED ONLY in LINKABLE-ASSETS.md. No outreach sent in this sprint.
6. Measurement layer: BASELINE RUN 2026-10-23, in CITATION-TRACKER.md. Web search subset queried honestly; AI answer surfaces without an accessible route are logged NOT RUN, never fabricated.

### Guardrail added by the sprint
Every WS8 content template opens with a 40 to 60 word answer block written for humans first. No cloaking, no bot-only text, no conflicting facts: when Patrick changed the All-Access price mid-sprint, WS8 surfaces were swept the same hour and the tracker logged the engines still repeating the old price as a recrawl fix task.
