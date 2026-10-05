# 02 — Information Architecture & Sitemap

## Route map

### app/(marketing) — public, no account required

| Route | Page | Notes |
|---|---|---|
| `/` | Homepage | Hero ("Learn everything the industry never taught you."), three paths (Academy / Directory / Services), free-package CTA, tagline "Art Means Business." everywhere |
| `/academy` | Academy index | Hero, category filters (8), learning paths (4), featured course; grid of 17 courses |
| `/academy/[slug]` | Course detail | 16:9 HeyGen video hero → title + outcome promise + meta (duration, level, related service) → sticky progress bar → MDX article body → checklist rail ("Mark what you've done" + Save) → "Don't want to DIY?" card → related-service CTA → 3 related courses |
| `/directory` | Directory app (data platform) | **Not a card grid.** Apollo/ZoomInfo-style: prominent search, faceted filters (category, state, genre), sortable table, bulk select, per-user saved lists, paid CSV export |
| `/services` | Services index | "Departments" framing, grouped by department; each card: **Preview / Use now / Download / Save to workspace** |
| `/services/[slug]` | Service detail | Preview of what it does, run/download CTA, "Save to workspace" (sign-up gate), related course + directory cross-links |
| `/free` | Business Registration Setup package | The wedge: guided EIN → LLC → bank-account checklist → PRO setup → track registration & claiming. Account creation is the package's endpoint |

### app/(app) — signed-in workspace

| Route | Page | Notes |
|---|---|---|
| `/app` | Dashboard + chat | Signed-in artist home. Conversational agent (Rostr) that executes all services against the artist's catalog; dashboard shows progress, history, saved lists, catalog overview |

### API

| Endpoint | Purpose |
|---|---|
| `/api/health` | Health check |
| `/api/chat` | Chat agent (AI SDK + AI Gateway) — executes services conversationally in /app |
| `/api/catalog` | Catalog backend — tracks, masters, metadata (ISRC, splits, credits), artwork, lyrics, release status |
| `/api/services/run` | Retired (410) — skill execution moved to `/api/harness/runs` |
| `/api/harness/runs` | Rostr v2 harness: reserve an entitled run, then `/{runId}/execute` |
| `/api/directory` | Directory search/filter (public view semantics enforced) |
| `/api/directory/export` | Bulk CSV export — **entitlement checked via Stripe** |

## The Directory as a data platform (Patrick's decision, 2026-09-14)

At ~83k listings, cards don't scale. UX targets:

- **Prominent search** front and center (name, market, category).
- **Faceted filters:** category (Playlist Curators, Music Blogs, Radio Stations, Venues & Promoters, A&R / Labels, Sync Supervisors, Influencers, Music Attorneys, Music Podcasts, Music Reviewers, Music Magazines, Newspapers, Press), state, genre.
- **Sortable table** of results: name, category, city/market, genres, audience/reach, verified badge, claimed profile.
- **Saved lists:** per-user (`directory_lists` + `directory_list_items`); listing detail links back to related Academy course + Service.
- **Bulk select** for building outreach lists.
- **Paid CSV export** via `/api/directory/export`.

**Access tiers (Patrick's call, 2026-09-14):**

| Tier | What they get | Enforcement |
|---|---|---|
| **Public (no account)** | Browse + search everything — names, categories, cities, descriptions. Contact info hidden. | Supabase `directory_listings_public` view (no contact columns), anon read |
| **Signed in (free)** | Contact details revealed — the account-creation incentive | Full table for authenticated users |
| **Paid** | Bulk CSV download/export | Entitlement checked at `/api/directory/export` via Stripe |

Marketing may still call it "the industry directory." Claiming/verifying a profile requires an account (growth loop). The "~48k contacts" figure from the original directory page is marketing copy — the verified seed is the starter pack; further extraction passes follow.

## Cross-link flywheel (every surface points at the others)

- Every course ends at a service ("Don't want to DIY?" card) and relevant directory targets.
- Every service card links to its Academy course and related directory categories.
- Every directory listing links back to the related course + service (e.g. Venue → "How to Promote Your Own Shows" → Venue Finder / Pitch Sequences; Curator → "Submit Music to Blogs & Playlists" → Target Finder).
- `/app` is the sink where it all converges — progress, history, agent runs.

## Anonymous → signed-in data model

- Academy progress: localStorage + visitor ID for anonymous (tracked from day one); synced to Supabase on signup and follows the artist into /app.
- Saved directory lists: require an account (this is the conversion lever alongside revealed contacts).
