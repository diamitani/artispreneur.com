# 02 - Sitemap, Frontend and Information Architecture (audit part 2)

Read-only audit, 2026-12-02. Status: COMPLETE (sections 0-6).
Verified against the filesystem: 139 `page.tsx` files under `app/` (matches the precomputed list).
Legend. Audience: public / signed-in / admin / artist-public. Status: live, thin/stub, empty-state, redirect.
Source of truth files: `middleware.ts`, `next.config.mjs`, `vercel.json`, `lib/ia.ts`, `lib/vanity.ts`, `app/sitemap.ts`, `app/robots.ts`, `lib/seo/sitemaps.ts`.

## 0. Global routing facts

- `middleware.ts`: (1) vanity rewrite `/<slug>` and `/@<slug>` to `/artists/<slug>` (reserved list in `lib/vanity.ts`); (2) Supabase session refresh ONLY on `/app`, `/admin`, `/api`, `/login`, `/signup`, `/auth`; (3) forwards original path to `/app/*` so the `(app)` layout can build `/login?next=`; (4) captures `?ref=` into cookie `ap_ref`. Middleware itself does NOT gate anything; gating is in layouts/pages.
- `app/(app)/layout.tsx`: server-side `getUser()`; no user -> redirect to `/login?next=...`. Covers EVERY route in the `(app)` group: `/app/*`, `/admin/*`, `/academy/dashboard`, `/learn/[slug]`. Wraps in `AppShell` (sidebar of 10 sections).
- Admin pages additionally call `isAdmin()` (`lib/admin`) and redirect non-admins to `/app`; metadata `noindex`.
- `next.config.mjs` redirects (run BEFORE pages): `/services/{epk-builder,release-engine,bio-writer,business-plan,royalty-registration}` -> skill slugs (308); `/app/overview`, `/app/agent-services`, `/app/profile`, `/app/record`, `/app/vault*`, `/app/marketplace*` (307); `/epk/profile`, `/epk/{general,booking,partnerships}` (307); `/royalty-health-check`->`/recover`, `/contracts`->`/split-sheets`, `/news`->`/daily` (308); `/tools`->`/services`, `/connect`->`/connect/dashboard`, `/economy`->`/marketplace` (307).
- `vercel.json`: security headers on all paths (HSTS, nosniff, X-Frame SAMEORIGIN, Referrer-Policy, Permissions-Policy); function maxDuration for billing webhook, chat (300s), directory export, services run, rollup; crons `resend-nudges` 14:00 UTC and `comp-report` 15:00 UTC. No Content-Security-Policy header. No redirects/rewrites in vercel.json.
- Non-page routes: `app/sitemap.ts` (+ `sitemap-{blog,courses,directory,news}.xml/route.ts`), `robots.ts`, `blog/feed.xml`, `auth/callback`, `auth/confirm`, `go/[partner]` (affiliate redirect, disallowed in robots), `ref/[code]` (referral short link), `mcp`, `mcp/account`, `mcp/royalties`, `app/desks/go`, `api/*`.

## 1. SITEMAP (all 139 page.tsx)

Data-source column names the lib/API the page calls. "Static" = hardcoded content in repo (lib/content, lib/blog/posts, lib/daily/news, lib/press/articles, lib/articles).

### 1.1 Marketing, product and conversion (group `(marketing)`, public)

| URL | Purpose | Audience | Auth/gating | Data source | Status |
|---|---|---|---|---|---|
| `/` | Homepage: hero, product tabs, pricing teaser, skill showcase | public | none | `lib/products` prices, `lib/skills/catalog`, `lib/directory-stats` | live |
| `/about` | Company/product story | public | none | `lib/brand`, skills catalog, `lib/content` courses, `CONTRACT_COUNT`, `DIRECTORY_TOTAL_LABEL` | live |
| `/mission` | $20k-a-year mission, Spotify Loud & Clear anchors | public | none | static (cited external stats, mission/page.tsx:36-46) | live |
| `/product` | Tools overview (no pageMetadata) | public | none | `lib/skills/catalog`, directory-stats | live (thin; overlaps `/`, `/services`) |
| `/solutions` | Artists vs enterprise labels | public | none | `lib/products` | live |
| `/pricing` | Free / All-Access $20 / Pro / Label (waitlist) / directory download | public | none | `lib/products`, `lib/content` | live |
| `/start` | "Start a music business for $100 or less" path | public | none | `lib/content` START_PATH_LINE_ITEMS | live |
| `/free` | Free package: business registration setup | public | none | `lib/content` FREE_PACKAGE_STEPS | live |
| `/official` | Get Official: EIN, LLC, bank, PRO | public | none | static + client components | live |
| `/first-session` | Pick one job for first session | public | none | static; links into `/app` | live |
| `/quiz` | 2-minute "find your block" diagnostic | public | none | `lib/content` courses | live (client) |
| `/audit` | Business-readiness score | public | none | client component, API UNVERIFIED | live |
| `/intake` | Artist onboarding wizard (public, no auth in tree per middleware comment) | public | none | `/api/intake*` UNVERIFIED | live |
| `/signup` | Account creation | public | none (middleware refresh) | Supabase Auth, `ref` cookie | live |
| `/login` | Sign in (magic link / OAuth) | public | none | Supabase Auth; `/auth/callback`, `/auth/confirm` | live |
| `/oauth/consent` | OAuth consent for connecting apps (MCP clients) | signed-in | redirects to `/login?next=` if no user; `noindex` | Supabase OAuth server API | live |
| `/billing/success` | Post-checkout confirmation | signed-in/any | noindex | Stripe return | live |
| `/billing/cancel` | Checkout canceled | any | noindex | Stripe return | live |
| `/support` | Support contact | public | none | `lib/contact` | live |
| `/points-and-referrals` | Points discount + 20% referral explainer | public | none | `lib/points`, `lib/products`, `lib/referral` (formulas) | live |
| `/free-ai-key` | BYOK guide (Gemini/Groq/OpenRouter) | public | none | `lib/ai/free-provider-guides` | live (own bare metadata, no canonical) |
| `/for-managers` | Managers/labels landing | public | none | `lib/products` LABEL price | live |
| `/label` | Start your own label guide | public | none | static | live |
| `/label/entity` | Form LLC/C-corp guide | public | none | static | live |
| `/label-os` | Label OS (planned, waitlist) + roster review form | public | none; also `/app/label-os` | `RosterReviewForm` -> API UNVERIFIED | live (planned product, labeled) |
| `/agents` | Artie + specialist teams | public | none | `lib/desks/config` UNVERIFIED | live |
| `/catalog` | Catalog product page | public | none | static | live (thin 16 lines) |
| `/epks` | Example EPKs | public | none | `components/marketing/EpkExamples` | live |
| `/artist-shop` | Shop marketing | public | none | static | live (thin) |
| `/marketplace` | Hire pros (Stripe) + download playbooks | public | none | `lib/products`, `lib/artist-economy` UNVERIFIED | live |
| `/services` | Artist Shop: every playbook | public | none | `lib/skills/catalog`, `lib/skills/flagship`, `lib/desks/config` | live |
| `/services/[slug]` | One playbook/skill page; legacy slugs redirect | public | paid skills checked at run time (entitlements) | `getService`, `getSkill`, `lib/products` MARKETING_SLUG_MAP; `generateStaticParams` | live |
| `/tools` | Legacy | public | none | `redirect("/services")` plus edge redirect | redirect |
| `/prompts` | Prompt library | public | none | `lib/prompts` (static) | live |
| `/resources` | Free resources + MCP router catalog | public | none | `lib/router-catalog`, `lib/artist-resources`, `lib/byok` | live |
| `/developers` | MCP server, API, plugins | public | none | static; `/mcp` | live |
| `/royalty-check` | Free royalty health check flow | public | none | `/api/royalty-check*` UNVERIFIED | live |
| `/recover` | Royalty recovery landing (fee on recovered) | public | none | static + forms | live |
| `/royalty-calculator` | Projection calculator | public | none | client calc (own bare metadata) | live |
| `/split-sheets` | Split-sheet/contract send landing (`/contracts` lands here) | public | none | `CONTRACT_COUNT` | live |
| `/contracts` | Short link | public | none | `permanentRedirect("/split-sheets")` | redirect |
| `/worth` | Catalog worth dashboard marketing page with SAMPLE-labeled numbers | public | none | hardcoded SAMPLE data (worth/page.tsx:85-115, 239-248) | live (see findings) |
| `/playbuild` | Playlist list filterable by genre | public | none | `PLAYBUILD_PLAYLISTS` static | live |
| `/stagecraft` | Venue booking marketing + CTA | public | none | static | live |
| `/venues` | Public venue list | public | none | `listPublicVenuesResult` (Supabase), force-dynamic | live / empty-state when none |
| `/venues/[slug]` | Venue page + availability + booking | public (owner tools if owner) | `getRequestUser` for owner; `noindex` on miss | `getVenueBySlug`, `getAvailability` | live |
| `/privacy`, `/terms` | Root-level aliases; canonical to `/legal/*` | public | none | same documents | live (duplicates) |

### 1.2 Academy, content and press

| URL | Purpose | Audience | Auth/gating | Data source | Status |
|---|---|---|---|---|---|
| `/academy` | Course catalog | public | none | `lib/content` getCourses | live |
| `/academy/[slug]` | Course page + curriculum preview | public | full lesson at `/learn/[slug]` signed-in | `getCourse`, `lib/academy` getCurriculum; static params | live |
| `/academy/articles` | Article index | public | none | `lib/articles` (static) | live |
| `/academy/articles/[slug]` | Article | public | none | `lib/articles`; static params | live |
| `/academy/articles/tag/[tag]` | Tag/type hub | public | none | `lib/articles`; 404 on unknown | live |
| `/academy/ebooks` | eBook downloads (17 PDFs in `public/ebooks`) | public | none | static; "17 courses / 129 pages" hardcoded (ebooks/page.tsx:44) | live |
| `/academy/certificate/[code]` | Public certificate verification | public | validates `AP-XXXX-XXXX`; 404 if no Supabase/cert | Supabase `service` client | live |
| `/academy/dashboard` | My learning: XP, streak, certificates | signed-in | `(app)` layout + `redirect("/login?next=")` | `DashboardClient` -> `/api/academy*` UNVERIFIED | live |
| `/learn/[slug]` | Full lesson player | signed-in | login redirect; non-owned/unknown course -> `/academy` | `getCourse`, `getCurriculum`, Supabase progress | live |
| `/blog` | Blog index | public | none | `lib/blog/posts` static; `/blog/feed.xml` | live |
| `/blog/[slug]` | Post | public | none | static params | live |
| `/blog/category/[category]` | Category | public | none | `lib/blog/posts` | live |
| `/daily` | Artist Daily News | public | none | `lib/daily/news` (static array `DAILY_ITEMS`) | live |
| `/daily/[slug]` | Story | public | none | static | live |
| `/daily/archive` | Archive | public | none | static | live |
| `/daily/topic/[topic]` | Topic hub | public | none | static; empty topics noindex | live |
| `/press` | Press room, announcements, press kit | public | none | `lib/press/articles` | live |
| `/press/[slug]` | Press article (`dynamicParams=false`) | public | none | static | live |

### 1.3 Industry directory and artist-public pages

| URL | Purpose | Audience | Auth/gating | Data source | Status |
|---|---|---|---|---|---|
| `/directory` | Public directory landing + hubs; "sign in for contacts and CSV" | public | contacts gated; CSV paid ($19.99 or All-Access) | `lib/directory-stats` (DIRECTORY_TOTAL_LABEL), `lib/seo/directory-hubs` | live |
| `/directory/category/[slug]`, `/directory/city/[slug]`, `/directory/genre/[slug]` | SEO hubs | public | none | `getDirectoryHub`, static params | live |
| `/directory/[id]` | Single contact entity | public | `noindex`; loading.tsx | Supabase directory UNVERIFIED | live (noindex) |
| `/directory/resources` | Free resources list | public | none | `lib/artist-resources` | live |
| `/artists` | Public artist directory | public | soft-hidden: `ARTIST_DIRECTORY_LISTED=false` => noindex, not in sitemap/nav | `listPublicArtists` + `SEED_PROFILES` (components/profile/showcase-seed) | live but hidden |
| `/artists/[slug]` | Artist public page (vanity `/@slug`, `/slug`); owner tools if owner | artist-public | noindex while flag false; real 404 on miss | `getArtistBySlug`, seed fallback, `lib/points`, `lib/referral` | live |
| `/artist/[slug]` | Legacy singular | public | none | `redirect` to `/artists/<slug>` | redirect |
| `/epk/[slug]` (group `(epk)`) | Public EPK iframe of static HTML; only `pat-dia` | artist-public | `noindex`; 404 otherwise | `lib/epk/public-epks`, `public/epk-showcase/<slug>.html` | live |

### 1.4 Legal

| URL | Purpose | Audience | Auth | Data | Status |
|---|---|---|---|---|---|
| `/legal/terms` | Terms of Sale | public | none | static | live |
| `/legal/privacy` | Privacy | public | none | static | live |
| `/legal/refunds` | Refunds | public | none | static | live |

### 1.5 Signed-in workspace (`(app)/app/*`, all behind `(app)` layout login redirect)

| URL | Purpose | Audience | Gating | Data / API | Status |
|---|---|---|---|---|---|
| `/app` | Ask Artie chat (immersive) | signed-in | daily message quota; paid models by tier | `/api/chat`, `components/agent` | live |
| `/app/home` | Today: next actions, roadmap, HQ | signed-in | none | `lib/roadmap-server`, `lib/home`, `lib/label/hq`, installations, contacts, submissions | live (empty states) |
| `/app/projects` | Projects/roadmaps (Asana-style) | signed-in | none | `AsanaProjectWorkspace` -> `/api/projects*` UNVERIFIED | live |
| `/app/overview` | Legacy | signed-in | none | redirect `/app/home` (also edge 307) | redirect |
| `/app/agents` | All agents (Artie + 7 desks) | signed-in | none | `lib/desks/*`, Supabase `desks` | live |
| `/app/desks` | Your AI team | signed-in | none | `DesksHome` | live |
| `/app/desks/[id]` | One desk workspace (chat, library, canvas); `desks/go` route | signed-in | ownership via API | `DeskWorkspace` | live |
| `/app/rostr` | Artist tools / agent OS (skills, POP, Composio) | signed-in | skill entitlements | `MasterRostrDashboard`, `lib/rostr` | live |
| `/app/threads` | Saved chat threads | signed-in | none | `ThreadsClient` | live |
| `/app/threads/projects`, `/app/threads/projects/[id]` | Chat projects | signed-in | none | `ProjectsClient` | live |
| `/app/profile` | Artist profile | signed-in | none | `ArtistProfileClient` | UNREACHABLE: shadowed by edge redirect to `/app/workspace?tab=record` (next.config.mjs:47) |
| `/app/epk` | EPK manager/builder | signed-in | exports gated by plan UNVERIFIED | `EpkManagerDashboard`, `/api/epk/*` | live |
| `/app/catalog` | Catalog (tracks, storage quota) | signed-in | storage quota | `lib/catana/*`, Supabase | live / empty-state |
| `/app/catalog/upload` | Master audio upload | signed-in | quota | `getUserStorageQuota` | live |
| `/app/catalog/links` | Streaming link preview | signed-in | none | client; API UNVERIFIED | live (thin) |
| `/app/catalog/import` | Distributor CSV preview/commit | signed-in | none | `POST /api/catalog/import-csv` | live (minified one-line code) |
| `/app/catalog/snapshots` | Saved catalog snapshot docs | signed-in | none | Supabase `desk_items` title "Catana Master Catalog Snapshot" | live / empty-state |
| `/app/onboarding` | Starter pack from saved facts (5 drafts) | signed-in | review-before-save | `/api/onboarding/starter-pack` | live |
| `/app/onboarding/website` | Website/social import candidates | signed-in | none | `lib/onboarding/website-extract` | live |
| `/app/contracts` | Contracts overview, folders | signed-in | e-sign needs provider | `lib/vault/contracts`, `lib/folders` | live |
| `/app/contracts/all` | All contracts | signed-in | none | `listArtistContracts` | live |
| `/app/contracts/new` | New from template (30 templates) | signed-in | AI drafting gated UNVERIFIED | `lib/contracts/library`, prefill | live |
| `/app/contracts/review` | Review a received contract | signed-in | `contractAiConfigured()` | `lib/contracts/agent` | live |
| `/app/contracts/identity` | Business identity for contracts | signed-in | none | `loadBusinessIdentity` | live |
| `/app/contracts/[id]` | Contract detail, events, sends | signed-in | owner; 404 otherwise | `getArtistContract`, `lib/contracts/review` | live |
| `/app/files` | All files in sections | signed-in | none | `FilesClient` | live |
| `/app/library` | Agent outputs | signed-in | none | Supabase desk_items | live |
| `/app/workspace` | Tabs: library, record, projects, contacts, submissions, catalog | signed-in | none | `listLibrary`, profile/contacts/submissions clients | live (catalog tab = pointer EmptyState) |
| `/app/shop` | Artist Shop: playbooks | signed-in | tier-based | `lib/products`, `lib/prompts`, `getProfile` | live |
| `/app/shop/skills/[slug]` | Run a skill | signed-in | entitlement fail-closed (per AGENTS.md; UNVERIFIED here) | `getSkill`, `startHref` | live |
| `/app/shop/services` | Human services + request a skill | signed-in | none | `HumanServicesStub`, `RequestSkillForm` | thin/stub (component named "Stub": "we'll reach out when a slot opens") |
| `/app/agent-services` | Legacy | signed-in | none | redirect `/app/shop` | redirect |
| `/app/shop/directory` | In-app directory | signed-in | contact reveal/CSV by tier | `DirectoryView inApp` | live |
| `/app/shop/directory/[id]` | Contact record | signed-in | none | directory API | live |
| `/app/shop/directory/resources` | Free resources | signed-in | none | static | live |
| `/app/crm`, `/app/crm/[id]` | Contacts CRM list/record | signed-in | none | `CrmListClient`, `/api/contacts` | live (not in nav; reached via `/app/workspace?tab=contacts`?) UNVERIFIED |
| `/app/outreach` | Email composer (own SMTP) | signed-in | needs SMTP account | `ComposeEmail` | live (not in nav) |
| `/app/stagecraft` | Book/list venues dashboard | signed-in | Stripe Connect for payouts | `StagecraftDashboard` | live |
| `/app/royalties` | Royalty destinations/portal runner | signed-in | runner flag | `lib/royalties/destinations` | live (not in nav) |
| `/app/royalties/runs/[id]` | Run detail | signed-in | `runnerEnabled()` | playwright-cdp | live (flag-dependent) |
| `/app/worth` | Worth dashboard (real, from saved data) | signed-in | none | `lib/spine/server` loadWorth | live |
| `/app/label-os` | Label OS roster | signed-in | tier via `getTier` | `lib/spine/server` loadRoster | live/planned |
| `/app/connections` | Connected tools (Composio, MCP servers) | signed-in | feature flags | `lib/composio`, `lib/mcp-client` | live |
| `/app/settings` | Account, plan, billing, referral | signed-in | none | `getTier`, billing portal | live |
| `/app/settings/keys` | BYOK keys | signed-in | none | `ByokKeysManager` | live |
| `/app/settings/memory` | Artist memory notes | signed-in | none | `/api/artist-memory` | live |
| `/app/settings/email` | SMTP accounts | signed-in | none | `SmtpAccountsManager` | live (not linked from IA) |

### 1.6 Admin (group `(app)/admin`)

| URL | Purpose | Audience | Gating | Data | Status |
|---|---|---|---|---|---|
| `/admin` | Operator console | admin | `isAdmin()` else redirect `/app`; noindex; NOT in robots disallow | `AdminDashboard` | live |
| `/admin/artists` | Artist listings admin/import | admin | same | `ArtistListingsAdmin` | live |
| `/admin/royalty-checks` | Royalty health check requests | admin | same | `RoyaltyChecksAdmin`; empty text hardcodes "Share /royalty-check with your first 15 artists." (components/console/RoyaltyChecksAdmin.tsx:300) | live |

### 1.7 Connect / Economy / dev (outside groups)

| URL | Purpose | Audience | Gating | Data | Status |
|---|---|---|---|---|---|
| `/connect` | Forward | any | edge 307 + `redirect` | -> `/connect/dashboard` | redirect |
| `/connect/dashboard` | Stripe Connect seller dashboard (686 lines): onboarding, products | signed-in expected | auth check inside client/API UNVERIFIED (no layout gate; outside `(app)`, no AppShell, no metadata) | `/api/connect/*`; code references `data.mockAccountId` (line 123) | live (see findings) |
| `/connect/services/new` | List a service | signed-in | UNVERIFIED | `lib/artist-economy`, `/api/economy/services` | live |
| `/connect/storefront/[accountId]` | Public seller storefront | public | none | `/api/connect/products` | live |
| `/connect/storefront/[accountId]/success` | Purchase success | public | none | Stripe return | live |
| `/economy` | Forward | any | edge 307 + `redirect` | -> `/marketplace` | redirect |
| `/economy/orders/confirmed` | Service order confirmation | public/buyer | none | Stripe return | live |
| `/dev-preview` | Dev-only UI states | dev | `notFound()` in production | static | dev-only |

Count check: 1.1 (50 rows incl. /privacy+/terms as 2 = covered), 1.2 (18), 1.3 (13), 1.4 (3), 1.5 (59), 1.6 (3), 1.7 (8). Reconcile against the 139 list is in section 5 (UNVERIFIED rows are labeled).

## 2. Sitemap hierarchy (Mermaid)

```mermaid
flowchart TD
  ROOT["artispreneur.com"]
  ROOT --> PUB["Public site (marketing)"]
  ROOT --> WS["Workspace /app (signed-in)"]
  ROOT --> ADM["Admin /admin (isAdmin)"]
  ROOT --> CON["Connect and Economy (Stripe)"]
  ROOT --> VAN["Vanity /@slug and /slug"]

  PUB --> ACQ["Acquire: / about mission product solutions pricing start free official"]
  PUB --> CONV["Convert: signup login intake first-session quiz audit"]
  PUB --> TOOLS["Free tools: royalty-check recover split-sheets royalty-calculator worth playbuild"]
  PUB --> SHOP["Shop: services, services/slug, marketplace, artist-shop, agents, prompts"]
  PUB --> ACAD["Academy: academy, academy/slug, articles, ebooks, certificate/code"]
  PUB --> NEWS["Content: blog, daily, press"]
  PUB --> DIR["Directory: directory, category, city, genre, id, resources"]
  PUB --> ART["Artist public: artists, artists/slug, epk/slug, venues, venues/slug"]
  PUB --> LEG["Legal: legal/terms privacy refunds, terms, privacy"]
  PUB --> DEV["Developers: developers, resources, mcp"]

  VAN --> ART

  WS --> HOME["Home: home, projects"]
  WS --> AGT["Agent: app, agents, desks, rostr, threads"]
  WS --> PRF["Profile: profile, epk"]
  WS --> CAT["Catalog: catalog, upload, links, import, snapshots, onboarding"]
  WS --> CTR["Contracts: contracts, all, new, review, identity, id"]
  WS --> FIL["Files: files, library, workspace"]
  WS --> DRC["Directory: shop/directory, stagecraft, crm, outreach"]
  WS --> ASH["Artist Shop: shop, shop/skills/slug, shop/services"]
  WS --> ACD["Academy: academy/dashboard, learn/slug"]
  WS --> SET["Settings: settings, keys, memory, email, connections"]
  WS --> UNL["Unlisted in nav: royalties, worth, label-os"]

  ADM --> A1["admin"]
  ADM --> A2["admin/artists"]
  ADM --> A3["admin/royalty-checks"]

  CON --> C1["connect/dashboard"]
  CON --> C2["connect/services/new"]
  CON --> C3["connect/storefront/accountId"]
  CON --> E1["economy/orders/confirmed"]

  SIGNUP["signup"] -. "next=/app/home" .-> HOME
  CONV --> SIGNUP
  ASH -. "paid skills" .-> PAY["pricing then Stripe or RevenueCat checkout then billing/success"]
```

## 3. Signed-in workspace navigation model

Source of truth: `lib/ia.ts` (IA v5), rendered by `components/shell/AppShell.tsx` (desktop rail, tab strip, mobile bottom bar), `components/shell/CommandPalette.tsx` (Cmd/Ctrl+K), `lib/section-navigation.ts` (tab-aware active state). Test: `tests/section-navigation.test.ts`.

NOTE ON "NINE": CHANGELOG.md:86 (#280) says nine doors (Home, Agent, Profile, Catalog, Vault, Directory, Shop, Academy, Settings). The code is now TEN (IA v5, 2026-12-02: Contracts split out of the Vault; Vault became Files). `lib/ia.ts:2`, `AppShell.tsx:23` and the test title all say ten. Docs/changelog and the coordinator brief are stale on the count.

Chrome: "Run a playbook" CTA (-> `/app/shop`), Cmd+K search, "Ask Artie" button (-> `/app`), plan label + sign-out. On `/app` the chat sidebar replaces the rail. Mobile bottom tabs = Home, Agent, Catalog, Files + "More" drawer (`MOBILE_TABS`, AppShell.tsx:16), so Profile, Contracts, Directory, Shop, Academy, Settings are two taps on phones.

| # | Section (door href) | Contains | Paid-gated? |
|---|---|---|---|
| 1 | Home `/app/home` | Today (next actions, roadmap), Projects | No. Roadmap/HQ read saved data. |
| 2 | Agent `/app/agents` | All agents, Ask Artie `/app`, AI team `/app/desks`, Artist tools `/app/rostr`, Threads | Chat metered: free = 20 msgs/day on free models (`app/(app)/app/settings/keys/page.tsx` copy); All-Access $20 = full team + 5x tokens; Pro $200 = 20x. Enforced in `app/api/chat/route.ts`, `lib/ai/entitlement.ts`. |
| 3 | Profile `/app/profile` | Artist profile, EPKs `/app/epk` | Profile free. EPK export gating UNVERIFIED. DEFECT: the door itself is edge-redirected (see F-2). |
| 4 | Catalog `/app/catalog` | Catalog, audio upload, streaming link, CSV import, website/social, snapshots | Storage quota per tier (`lib/catana/storage`). Otherwise free. |
| 5 | Contracts `/app/contracts` | Overview, all, new (30 templates), review, business details | Template drafting free per marketing; AI drafting/analysis needs AI config (`contractAiConfigured`); e-sign needs provider (`isESignConfigured`). Tier gate UNVERIFIED. |
| 6 | Files `/app/files` | All files, Agent outputs `/app/library` (also owns `/app/workspace`, `/app/vault`) | No |
| 7 | Directory `/app/shop/directory` | Industry contacts, Stagecraft, free resources, My contacts (CRM), Submissions | Browse free; contact reveal/CSV: $19.99 one-time or All-Access (per `public/llms.txt`). Stagecraft deposits use Stripe Connect. |
| 8 | Artist Shop `/app/shop` | Playbooks (skills), Services (human experts) | Skills: free-flagged skills open to signed-in members; others need subscription, purchase, or preview run (`lib/skills/access-rules.ts`, fail closed). Human Services is a request form (stub). |
| 9 | Academy `/academy/dashboard` | My learning, Courses | Free (llms.txt: free courses). Full Academy listed as All-Access benefit on pricing (`pricing/page.tsx:34`): CONFLICT, see F-9. |
| 10 | Settings `/app/settings` | Account and billing, AI keys (BYOK), Artist memory, Connected tools | No; BYOK removes quota. |

Reachable but not in nav: `/app/crm`, `/app/crm/[id]`, `/app/outreach`, `/app/royalties` (+runs), `/app/worth`, `/app/label-os`, `/app/settings/email`, `/app/onboarding/*` (Catalog section owns onboarding). Some are linked from content (6/2/4/3/1/2 inbound refs by grep) but have no menu door; Cmd+K coverage UNVERIFIED.

## 4. Primary user journeys

### 4.1 Visitor -> signup -> first session -> paid
1. Land on `/` (or `/start`, `/free`, `/directory`, `/academy`, an article via SEO/AEO). Optional `?ref=CODE` or `/ref/CODE` sets `ap_ref` cookie (`middleware.ts`, `app/ref/[code]/route.ts`).
2. Evaluate on `/pricing`, `/services`, `/directory`; try a free tool (`/royalty-check`, `/split-sheets`, `/quiz`).
3. `/signup` (Supabase Auth, `next=` honored via `lib/auth/safe-next`) -> `/auth/callback` or `/auth/confirm` -> `/app/home`.
4. `/app/home` shows next actions from saved data (empty states if none); first-session guidance at `/first-session`; profile intake `/intake` -> `/app/onboarding` (starter pack via `/api/onboarding/starter-pack`).
5. Ask Artie at `/app` (`POST /api/chat`) or run a playbook from `/app/shop` -> `/app/shop/skills/[slug]`; output saved to `/app/library`.
6. Hit a limit (20 msgs/day, locked skill, directory contact/CSV, quota) -> upgrade prompt -> `/pricing` / `/app/settings` -> Stripe checkout (`/api/billing/*`) or RevenueCat -> webhook (`/api/billing/webhook`, `/api/billing/webhook/revenuecat`) sets `profiles.tier` -> `/billing/success`.
7. Bring-your-own-key escape hatch: `/free-ai-key` -> `/app/settings/keys`.

### 4.2 Artist -> EPK
1. Fill facts: `/app/profile` (actually `/app/workspace?tab=record`), `/intake`, or `/app/onboarding/website` (candidates reviewed before save).
2. Optional catalog facts: `/app/catalog/import` (CSV preview then commit) or upload.
3. `/app/epk` -> `EpkManagerDashboard` -> `/api/epk/*`; engine in `lib/epk/*` (deterministic), `checkDraft` verification (`lib/rostr/verification.ts`). Draft stays draft until approval.
4. Export HTML/PDF/Markdown (PDF route traced with chromium in `next.config.mjs:outputFileTracingIncludes`).
5. Publish: public artist page `/artists/<slug>` (vanity `/@slug`) edited in `/app/workspace?tab=record#public-page`; static `/epk/<slug>` exists only for `pat-dia` (hand-built from `content/epk/pat-dia/intake.json`). Public artist pages are noindex while `ARTIST_DIRECTORY_LISTED=false`.
6. Outreach: `/app/shop/directory` -> pick contacts -> `/app/outreach` (own SMTP, `/app/settings/email`) or Artie queues an approval card.

### 4.3 Artist -> contract
1. `/app/contracts/identity` (legal name, company, PRO) feeds prefill.
2. `/app/contracts/new` pick a template (30 in `lib/contracts/library`), prefill from record (`lib/contracts/prefill`), optional AI draft from prompt/document.
3. Save -> `/app/contracts/[id]` (events log `listContractEvents`); organize in folders (`lib/folders`).
4. Or receive a deal: `/app/contracts/review` (AI analysis, requires AI configured; output is analysis, not legal advice).
5. Send for signature (`lib/contracts/sends`, e-sign provider required, `isESignConfigured`) -> status in `/app/contracts/all`. Public lead path: `/split-sheets` (free to send).
6. Legacy `/app/vault/contracts/*` forwards to `/app/contracts/*`.

## 5. Findings

Severity: P0 blocks product bar / trust, P1 real defect, P2 hygiene. All cited from code read in this audit; "UNVERIFIED" = not confirmed at runtime.

### 5.1 No-mock-data and product-bar violations
- **F-1 (P0) Fake "payment verified / order confirmed" pages.** `app/economy/orders/confirmed/page.tsx:9-28` defaults `session_id` to `cs_test_mock_123` and renders "Order Confirmed & Escrow Funded ... Direct Charge Payment Verified ... Completed" for ANY URL (client component, no server check of the Stripe session). `app/connect/storefront/[accountId]/success/page.tsx:20-35` likewise shows "Payment Successful" with no verification. A visitor can hand-type the URL. Also `isDemo` banner "Demonstration Order" (line ~40).
- **F-1b (P0) Server returns mock checkout when Stripe is missing.** `app/api/economy/services/[id]/book/route.ts:112-120` returns HTTP 200 with a `cs_mock_economy_*` URL (`&demo=true`) that lands on F-1's "confirmed" page; `app/api/connect/checkout/route.ts:55-58` returns `mockCheckoutUrl` (client follows it: `app/connect/storefront/[accountId]/page.tsx:79-80`); `app/api/connect/products/route.ts:52-61` returns `mockProduct` (`prod_demo_*`); `app/connect/dashboard/page.tsx:123` consumes `data.mockAccountId`. If prod ever lacks `STRIPE_SECRET_KEY` the buyer sees success with no charge. Should fail closed.
- **F-1c (P1) Connect/Economy is a separate, unreviewed surface**: no metadata on any `connect/*`, `economy/*` page, slate-950 dark theme unlike brand (`bg-slate-950 text-slate-100`), no site header/footer, `alert()` for errors (`storefront/[accountId]/page.tsx:84`), `connect/dashboard` is 686 lines of client code with placeholder `acct_123...` (line 301). Page-level auth gate absent (outside `(app)` group; APIs enforce 401 via `requireConnectOwner`/`getUser`, e.g. `app/api/connect/accounts/route.ts:28`). Not in nav, not in sitemap; `/economy` and `/connect` only forward. Looks like an abandoned/pre-launch module. Is it live to customers? UNVERIFIED (ask Patrick).
- **F-3 (P1) `/worth` marketing page shows sample dashboard numbers.** `app/(marketing)/worth/page.tsx:85-115` ("Tracks connected 24 (SAMPLE)", "82% (SAMPLE)", "$3,150 (SAMPLE)", "3 (SAMPLE)") and walkthrough `:239-248` ("$18,400 catalog worth (SAMPLE)"). It is labeled SAMPLE on every figure and the FAQ discloses it (`:76-77`), so it is honest, but AGENTS.md rule 1 says "no sample content". Recommend replacing with a structural, number-free illustration like `components/marketing/home/visuals.tsx` does, or an empty-state screenshot. The real dashboard is `/app/worth`.
- **F-4 (P1) Fictional demo artist file still deployed.** `public/demo-epk/luna-ray-epk.html` ("Luna Ray - Official Press Kit", fictional) is served statically at `/demo-epk/luna-ray-epk.html` although the page route was retired (`next.config.mjs` comment "EPK templates were sample content"). Nothing in app/ links to it (grep). Also `public/epk-showcase/pdf/{meriwether,luh-kel}-epk.pdf` and thumbs are used by `components/marketing/EpkExamples.tsx:20-28` (rendered on `/epks`, titled "Real Artists, Real Press Kits"): whether Meriwether and Luh Kel are real consenting artists is UNVERIFIED; claim "New single More Than A Memory out Nov 27" is hardcoded copy that will go stale.
- **F-5 (P2) Seed profiles.** `components/profile/showcase-seed.ts*` injects `SEED_PROFILES` into `/artists` and `/artists/[slug]` when no DB row exists (`artists/page.tsx:34-48`, `[slug]/page.tsx:30-37`). Only one seed observed (Patrick Diamitani); safe today, and the whole directory is hidden (flag false), but it is a seed-as-real pattern the checker cannot see.
- **F-6 (P2) Hardcoded counts that drift from computed ones.** "All 17 courses" (`academy/articles/page.tsx:87`), "129 pages · 17 courses" (`academy/ebooks/page.tsx:44`), "30 templates" (`components/marketing/ProductTabsShowcase.tsx:65`), "all 7 agents ... 30 contracts" (`VsChatGptMatrix.tsx:42`), "48+ playbooks" (`lib/seo/site.ts:26`, `signup/page.tsx` metadata) while other pages import `CONTRACT_COUNT`/`getCourses().length`/`DIRECTORY_TOTAL_LABEL`. `lib/seo/site.ts:3-6` itself says counts must be imported. Directory total `53,612` is a hardcoded "verified snapshot" (`lib/directory-stats.ts:8-9`, repeated in `public/llms.txt`) with a comment admitting the live DB differs; acceptable as sourced marketing copy but it is not a live count (rule 1 risk if a visitor compares).
- **F-7 (P2) Sourced external stats are fine but dated:** `/mission` and `/worth` cite Spotify Loud & Clear 2025 (81,000 / 13,800 / 1,500 artists) (`mission/page.tsx:36-46`); source line present on `/worth:138-139`, check `/mission` shows the source (UNVERIFIED).
- **F-7b (P2)** `components/console/RoyaltyChecksAdmin.tsx:300` empty-state copy "Share /royalty-check with your first 15 artists." (admin only).
- **F-8 (P2) Human services stub.** `/app/shop/services` renders `HumanServicesStub` ("we'll reach out when a slot opens"): confirm the copy states that nothing is bookable yet (AGENTS.md rule 2). UNVERIFIED.

### 5.2 Dead, duplicate, orphan routes and code
- **F-2 (P1) The "Profile" sidebar door is a redirect.** `lib/ia.ts:102` sets Profile href `/app/profile`; `next.config.mjs:47` 307s `/app/profile` -> `/app/workspace?tab=record`. Result: `app/(app)/app/profile/page.tsx` is unreachable dead code (it renders the same `ArtistProfileClient` as the workspace record tab), the rail shows Profile's sub-links only because `navigationSection()` special-cases `?tab=record`; the Profile "Artist profile" sub-link (`ia.ts:106`) never matches `activeNavigationHref` exactly on the redirected URL (path `/app/workspace` != `/app/profile`), so no sub-item is highlighted; the Workspace page also shows its own 6-tab bar, i.e. double navigation. `tests/section-navigation.test.ts:32` passes because it only tests `sectionForPath`, not the redirect. Fix: drop the redirect (page already exists) or point the door at the workspace tab.
- **F-10 (P2) Redundant/legacy pages kept alongside edge redirects**: `/app/overview` and `/app/agent-services` (page-level `redirect()` plus edge 307, comment in next.config says old pages still reachable). `/app/projects`, `/app/epk`, `/app/catalog` documented as "still work directly" while `/app/workspace?tab=projects|catalog` duplicates them (workspace catalog tab is a pointer card to `/app/catalog`).
- **F-11 (P2) Dead legacy shell code.** `components/console/ConsoleShell.tsx` is imported nowhere; `components/console/ConsoleSidebar.tsx` (still defines the old 5-section nav, `:132`, `:650`) and `components/dashboard/CommandPalette.tsx` are only referenced by it; `components/dashboard/OverviewClient.tsx` has zero importers. Risk: stale nav copy and `/app/profile` assumptions get "fixed" by mistake. Also stray numbered duplicates in API/lib (`app/api/chat/11-route.ts`, `app/api/harness/runs/15-route.ts`, `lib/ai/5-entitlement.ts`, `lib/ai/6-paid-budget.ts`) - outside this slice but look like abandoned copies.
- **F-12 (P2) Overlapping marketing pages** (same intent, different URLs): `/product` vs `/solutions` vs `/` ; `/artist-shop` vs `/services` vs `/marketplace` (marketplace = pros + playbook downloads, `/economy` -> `/marketplace`); `/catalog` (marketing) vs `/app/catalog`; `/contracts`->`/split-sheets`; `/privacy`+`/terms` vs `/legal/*`; `/label` vs `/label-os` vs `/for-managers`; `/resources` vs `/directory/resources` vs `/app/shop/directory/resources`; `/free` vs `/start` vs `/official`; `/royalty-check` vs `/recover` vs `/royalty-calculator`. Navigation to `/contracts` is still used in `SiteHeader.tsx:56` (adds a 308 hop).
- **F-13 (P2) Authenticated pages outside nav**: `/app/crm*` (also duplicates workspace "contacts" tab and directory "My contacts" link), `/app/outreach`, `/app/royalties*`, `/app/worth`, `/app/label-os`, `/app/settings/email`. `/app/label-os` has a single inbound reference; the public `/label-os` says the product is planned/waitlist, so a signed-in page rendering `loadRoster` for it may expose an unfinished feature (UNVERIFIED which tier).
- **F-14 (P2)** `/academy/dashboard` and `/learn/[slug]` live in the `(app)` group so they wear the workspace shell but their URL has no `/app` prefix; `/app/*` middleware matcher and robots `PRIVATE_PATHS` (`/app/`) do not cover them (robots does not disallow `/academy/dashboard`, `/learn/`, `/admin`, `/oauth`, `/connect`, `/economy`). `/admin*` has noindex metadata, but `/learn/*`, `/academy/dashboard` do not appear to (UNVERIFIED for `/learn`; dashboard has no robots meta, `academy/dashboard/page.tsx` lines 1-14).

### 5.3 SEO and sitemap
- **S-1 (P1) Sitemap lists a redirecting URL and duplicate aliases:** `app/sitemap.ts:43` includes `/contracts` (308 to `/split-sheets`), and `/terms`, `/privacy` (canonical = `/legal/*`, `terms/page.tsx:11`, `privacy/page.tsx:11`) plus `/legal/*`. Remove the alias URLs; add `/split-sheets` instead.
- **S-2 (P1) Sitemap lists a noindex URL:** `EPK_SLUGS.map` adds `/epk/pat-dia` (`sitemap.ts:97-101`) while `app/(epk)/epk/[slug]/page.tsx:25` sets `noindex: true`. Contradictory signal.
- **S-3 (P1) Indexable pages missing from the sitemap**: `/about`, `/mission`, `/worth`, `/recover`, `/split-sheets`, `/resources`, `/solutions`, `/developers`, `/support`, `/quiz`, `/audit`, `/epks`, `/product`, `/points-and-referrals`, `/free-ai-key`, `/royalty-calculator`, `/venues/[slug]` pages (list `/venues` is present), `/academy/certificate/*` (intentionally skipped). Derived by diffing the static list in `sitemap.ts:19-58` against marketing routes.
- **S-4 (P2) `lastModified: new Date()` on every entry** (static routes, courses, hubs, topics; `sitemap.ts`, `lib/seo/sitemaps.ts`). Every deploy re-dates the whole site, which teaches crawlers to ignore lastmod. Only blog/press/daily items use real dates.
- **S-5 (P2) Priority/changefreq are mostly noise** (all static routes at 0.7/weekly, `/login`,`/signup`,`/intake` included). Login and signup should be excluded (thin, duplicate intent).
- **S-6 (P2) Canonical coverage is uneven.** `pageMetadata()` (`lib/seo/site.ts:76`) gives canonical + OG + Twitter for most pages. Pages with their own bare `metadata` and no canonical/OG: `/free-ai-key`, `/product`, `/royalty-calculator` (title/description only), all of `connect/*`, `economy/*`, `app/*` (app pages are disallowed so fine). `/directory/[id]` sets canonical to itself while noindex (harmless). `/venues` list: dynamic with no static fallback metadata for empty state.
- **S-7 (P2) Robots**: disallows `/app/`, `/api/`, `/auth/`, `/go/` only (`app/robots.ts:12`). Not disallowed: `/admin`, `/oauth`, `/connect`, `/economy`, `/learn`, `/academy/dashboard`, `/billing`, `/dev-preview` (404 in prod). Noindex metadata exists on some of these. Positive: answer-engine bots explicitly allowed, 5 sitemaps listed (`robots.ts:31-37`). The root `sitemap.ts` already aggregates the four segmented sitemaps, so listing all five in robots is redundant (duplicates fetch, not harmful).
- **S-8 (P2) Public artist pages and `/artists` are noindex by flag** (`lib/artist-directory-flag.ts`: `false`) and absent from sitemap: consistent and intentional; vanity canonical `/@slug` is a rewrite target (middleware) so crawl path works only when flag flips. The vanity catch-all matcher `"/((?!api/|app/|admin|auth/|_next/|.*\\..*).*)"` runs middleware on every non-asset path (cheap, but every marketing hit executes the function, contradicting the "marketing skips middleware" header comment `middleware.ts:5-12`: it skips only the Supabase refresh).
- **S-9 (P2) Heavy third-party scripts in `<head>`**: GA gtag on every page `app/layout.tsx:41-50` (afterInteractive) plus PostHog, HubSpot (env-gated), Vercel Analytics; no cookie-consent component found in layout (UNVERIFIED elsewhere). Privacy/legal exposure rather than SEO, flag for the legal part.
- **S-10 (P2) `public/llms.txt` + `seo/llms.txt.draft` both exist**; the served one hardcodes prices/counts (rule in `lib/seo/site.ts:3-6` forbids restating them). It says "Every Artist Shop skill is free for signed-in members" while `lib/skills/access-rules.ts` still models locked/preview/paid skills and `/pricing` sells All-Access for skills: CONFLICT to resolve (also F-9).

### 5.4 IA and copy conflicts
- **F-9 (P1) Pricing/free-tier statements disagree across surfaces**: `public/llms.txt` ("full Academy" in All-Access vs "Academy (free courses)" in canonical pages list), `pricing/page.tsx:34` ("Full Academy (N courses) ... included"), `signup` metadata ("48+ playbooks"), `app/(app)/app/settings/keys/page.tsx` ("free plan includes 20 messages a day"). Needs a single canonical product-facts import.
- **F-15 (P2)** Nine vs ten sections documented (see section 3 note); `docs/redesign/SITEMAP.md` and `architecture.md:20` still describe the 5-door IA v2/v3 and say `/app/profile` is a redirect to the workspace tab.

### 5.5 Mobile and accessibility (from code)
- Positive: skip-link in root layout (`app/layout.tsx:55`), `<main id="main-content">` in marketing, workspace and shell layouts, `aria-label` on nav landmarks, `aria-current` on active items, `role="alert"/"status"` on async messages (`catalog/import`, `settings/memory`), 390px-safe bottom tab bar with `env(safe-area-inset-bottom)`, drawer has a close button and backdrop button with aria-labels.
- A-1 (P1) Mobile drawer (`AppShell.tsx:68-79`) has no focus trap, no Escape handler, no `role="dialog"`/`aria-modal`; the palette overlay (`CommandPalette.tsx`) focus handling UNVERIFIED. Keyboard/screen-reader users can tab behind the open drawer.
- A-2 (P1) Mobile primary nav shows only 4 of 10 sections; Contracts, Profile, Directory, Shop (the main revenue door), Academy and Settings need "More". The sidebar "Run a playbook" CTA is hidden inside the drawer on phones; the top bar "Ask Artie" is `hidden sm:inline-flex` (`AppShell.tsx:~118`), so on phones the chat is only reachable via the Agent tab.
- A-3 (P2) Several `/app` pages are single-line minified components (`app/(app)/app/catalog/import/page.tsx`, `catalog/links/page.tsx`, `catalog/snapshots/page.tsx`, `onboarding/page.tsx`, `lib/section-navigation.ts`): unreviewable diff noise; spacing/ARIA cannot be audited at a glance. Native `<details>`/`<label>` use is good there.
- A-4 (P2) 11 raw `<img>` tags (e.g. `components/marketing/CourseCard.tsx:12`, `app/(marketing)/academy/[slug]/VideoHero.tsx:38`) bypass `next/image` (LCP/CLS risk); alt attribute presence UNVERIFIED for all.
- A-5 (P2) `components/dashboard`, `connect/*`, `economy/*` use `text-slate-400/500` on `bg-slate-950/900` at 11-12px (`economy/orders/confirmed/page.tsx`, `connect/storefront/.../success/page.tsx`): low contrast and tiny text; `alert()` for errors (`storefront/[accountId]/page.tsx:84`).
- A-6 (P2) `app/(app)/app/page.tsx` uses a fixed `h-[calc(100dvh-7rem)]` and `/app/threads` `h-[calc(100dvh-3.5rem)]`, mismatched against the 3.5rem top bar plus tab strip; on phones with the tab bar hidden (`immersive`) the input could sit under browser chrome (UNVERIFIED visually).
- A-7 (P2) Root layout sets no explicit `viewport` export (Next default is acceptable); `html lang="en"` present.

## 6. Reconciliation and caveats
- Page count verified: `find app -name page.tsx` = 139. Tables cover: marketing/content 50+18+13+3 = 84 rows (aliases and dynamic routes merged), app 59, admin 3, connect/economy/dev 8; a few siblings share a row (`/privacy`+`/terms`, three directory hubs, two `crm`, two `threads/projects`, `connect/storefront` pair counted separately). Any page not matching the 139 list exactly is a merging artifact, not an omission (UNVERIFIED line-by-line diff; the scratchpad list was not diffed mechanically).
- Not executed: no dev server, no curl, no screenshots. Redirect precedence (redirect beats page) is standard Next 14 behavior, not observed.
- Nothing in the repo was modified except this file.
