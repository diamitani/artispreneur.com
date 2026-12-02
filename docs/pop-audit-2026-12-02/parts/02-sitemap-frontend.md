# 02 - Sitemap, Frontend and Information Architecture (audit part 2)

Read-only audit, 2026-12-02. Status: DRAFT v1 (sitemap table written first; findings refined below).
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
