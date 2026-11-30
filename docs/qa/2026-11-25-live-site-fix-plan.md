# Live site fix plan (2026-11-25)

Source: production test of www.artispreneur.com on 2026-11-25 (deploy `9cca9f1f`, #215),
signed out. Report: https://claude.ai/artifact/RnoGqcrJrUKcfvKn1KBFWd

Read `AGENTS.md` before starting any work item. Every rule there applies: no mock data,
entitlements fail closed, migrations are additive and applied by Patrick, tests are part
of the change, one PR per work item, Patrick says "merge".

## How to run this plan

- One agent session per work item. Branch `fix/<id>-<slug>` from current `main`.
- Open one PR per work item, run `npx tsc --noEmit`, `npm run lint`, `npm test`.
- **WS0 goes first and alone.** `main` CI is red, so every other PR would fail until it lands.
- Then run in parallel: WS1, WS3, WS4, WS5, WS8. They touch different files.
- WS7 (performance) runs after WS8 (accessibility). Both edit marketing components.
- WS2 and WS6 need Patrick. WS2 needs his approval to apply migrations. WS6 and WS10
  need a signed-in QA account.

| ID | Priority | Work item | Needs Patrick | Size |
|----|----------|-----------|---------------|------|
| WS0 | P0 | Make `main` CI green again | No | XS |
| WS1 | P0 | EPK page renders instead of a blank screen | No | XS |
| WS2 | P0 | Missing database objects (Stagecraft and others) | Applies migrations | S |
| WS3 | P1 | Stop the two 401 console errors on every public page | No | S |
| WS4 | P1 | Link previews (Open Graph, Twitter) and canonical URLs | No | S |
| WS5 | P1 | Free chat falls back when the free model fails | No | M |
| WS6 | P1 | EPK PDF export works on Vercel | QA account | M |
| WS7 | P2 | Mobile performance and the slow directory | No | L |
| WS8 | P2 | Accessibility fixes (contrast, headings, directory) | No | S |
| WS9 | P3 | Housekeeping | Branch cleanup | XS |
| WS10 | P2 | Signed-in smoke tests so this is caught automatically | QA account | M |

---

## WS0. Make `main` CI green again (P0)

**Evidence.** `npm test` fails on `main` at `tests/connection-status-ui.test.mts:35`:
"exhausted users see a real limit" expects `/provider quota/`. #215 changed the copy in
`components/agent/ArtieQuickStart.tsx` to "Add your own AI key to keep chatting, or wait
for the daily reset below." Because the test script chains with `&&`, nothing after this
file runs in CI. Every other step passes when run on its own (15 more tests).

**Do.** Update the assertion to match the new artist-language copy. Keep the intent: an
exhausted user sees a real limit, a way to continue (their own key) and the reset, and
never the "No AI key or card needed" promise. Do not change the component copy back.

**Done when.** `npm test` exits 0 on the branch. CI on the PR is green.

## WS1. EPK page renders instead of a blank screen (P0)

**Evidence.** `/epk/pat-dia` is a white screen. It frames `/epk-showcase/pat-dia.html`,
and `vercel.json` (line 38, `"source": "/(.*)"`) sends `X-Frame-Options: DENY` on every
URL, so the browser refuses to show the site's own EPK file.

**Do.**
1. In `vercel.json`, change `X-Frame-Options` from `DENY` to `SAMEORIGIN`. Outside sites
   still cannot frame Artispreneur pages.
2. Add a test (for example `tests/security-headers.test.ts`) that reads `vercel.json` and
   asserts: the global header is `SAMEORIGIN`, HSTS, `nosniff`, referrer and permissions
   policies are still present. Add it to the `npm test` chain.
3. Check the other same-site iframes still work: `components/epk/EpkManagerDashboard.tsx:581`.

**Done when.** On the PR's Vercel preview, `/epk/pat-dia` shows the EPK. The response for
`/epk-showcase/pat-dia.html` carries `X-Frame-Options: SAMEORIGIN`.

## WS2. Missing database objects (P0, Patrick applies)

**Evidence (Vercel runtime log, last 7 days).**
- `Could not find the table 'public.venues'`: 9 events, 8 visitors, still happening today.
  Defined in `supabase/migrations/049_stagecraft.sql`. Listing a venue, the waitlist and
  booking requests cannot save. A deposit check also failed on 24 Nov.
- `Could not find the function public.consume_rate_limit_bucket`: 305 events, 47 visitors,
  last seen 18 Nov. Defined in `019_rate_limit_buckets.sql`. Hit chat, billing checkout,
  contracts and integrations, which fell back to a per-instance limiter.
- `Could not find the table 'public.agent_files'`: 1 event, 19 Nov. Defined in
  `044_agent_files.sql`. A chat file save failed.

The agent cannot see the production database. Patrick applies migrations.

**Agent does.**
1. Write `scripts/db/verify-schema.sql`: a read-only query that lists, for each migration
   in `supabase/migrations/`, whether its tables and functions exist. Patrick runs it in
   the Supabase SQL editor and pastes the result.
2. Fix the honest-state bug on `/venues`. When the venue query fails, show an error state
   ("Venue listings are unavailable right now"), not "No venues listed yet / Stagecraft is
   brand new". An error is not an empty marketplace (AGENTS.md rule 1). Same for the
   Stagecraft waitlist form: show the real failure.
3. Note in the PR that two migrations share the number `044` (`044_agent_files.sql`,
   `044_computer_paid_meter.sql`). Do not rename applied migrations; record it in
   `docs/22-runbook.md`.

**Patrick does.** Run the verify script, then apply whatever is missing (at least
`049_stagecraft.sql`).

**Done when.** The verify script shows every migration present. No `schema cache` errors
in Vercel for 48 hours.

## WS3. Stop the two 401 console errors on every public page (P1)

**Evidence.** Every signed-out page logs two console errors (Lighthouse "Browser errors
were logged" on all pages tested). `components/marketing/SiteHeader.tsx:123` calls
`/api/intake` to learn whether someone is signed in. `components/agent/AgentNudges.tsx:115`,
mounted in `app/(marketing)/layout.tsx`, calls `/api/chat/usage`. Both return 401 when
signed out.

**Do.** Add a small `GET /api/session` that always returns 200 with `{ signedIn: boolean }`
and nothing else. Use it in `SiteHeader`. In `AgentNudges`, skip the usage call when the
session says signed out. Do not loosen auth on `/api/intake` or `/api/chat/usage`; they
must keep returning 401 to signed-out callers. Add tests for both.

**Done when.** A signed-out load of `/`, `/pricing` and `/directory` has zero console
errors. Signed-out `GET /api/intake` and `/api/chat/usage` still return 401.

## WS4. Link previews and canonical URLs (P1)

**Evidence.** None of the 178 sitemap pages has `og:*` or `twitter:*` tags, and there is no
`og:image`. 33 pages have no canonical link, including `/`, `/pricing`, `/start`, `/free`,
`/marketplace`, `/services`, `/prompts`. `app/layout.tsx` sets no `metadataBase`,
`openGraph`, `twitter` or `alternates`.

**Do.**
1. In `app/layout.tsx`, set `metadataBase: new URL("https://www.artispreneur.com")`,
   default `openGraph` and `twitter` (`summary_large_image`) using the existing tagline.
2. Add a default share image: `app/opengraph-image.png` (1200x630) built from the real logo
   in `public/artispreneur-logo.png` and brand colors. No stats, no invented claims.
3. Add `alternates: { canonical: "<path>" }` to each page's metadata, or a helper that
   pages call. Cover all 33.
4. Add a test that renders a few pages' metadata and checks `openGraph.images` and
   `alternates.canonical`.

**Done when.** On the preview deploy, all sitemap pages have `og:image`, `twitter:card`
and a canonical link. A pasted link shows a card in Slack or iMessage.

## WS5. Free chat falls back when the free model fails (P1)

**Evidence.** 6 chat failures in 7 days, for at least 3 visitors: `openrouter/google/gemma-4-31b-it:free`
(5) and `gemma-4-26b-a4b-it:free` (1), "Failed after 3 attempts. Provider returned error".
Routing lives in `lib/ai/free-pool.ts` and `lib/model-router.ts`.

**Do.** After the retries on one free model fail, try the next free model in the pool once
before giving up, within the existing 280s stream watchdog (#188). Keep the refund path
(#201) when nothing was answered. Show the visitor a plain retry message, never a blank
reply. No paid model on the free route (entitlements fail closed).

**Done when.** A test with a mocked provider error on the first model gets an answer from
the second. Extend `tests/free-pool-latency.test.mts` or `tests/model-selection.test.ts`.

## WS6. EPK PDF export works on Vercel (P1, needs QA account)

**Evidence.** `/api/epk/packages/[id]/pdf`: Chromium failed to start on 19 Nov
(`libnss3.so: cannot open shared object file`), plus two 60-second timeouts. No errors
since 19 Nov, so it may already be fixed. Not testable signed out. `lib/epk/pdf.ts` uses
`@sparticuz/chromium` with `playwright-core`. The route has `maxDuration = 60`.

**Do.** With the QA account, export one EPK PDF on a preview deploy. If it fails, pin the
`@sparticuz/chromium` version that matches the Vercel Node runtime, and raise
`maxDuration` (chat already allows 800s). Add the PDF export to the WS10 smoke suite.

**Done when.** A PDF downloads on the preview deploy in under 60 seconds, three times in
a row.

## WS7. Mobile performance and the slow directory (P2)

**Evidence (Lighthouse mobile, 25 Nov).**

| Page | Perf | Main content shown | Script blocking |
|------|------|--------------------|-----------------|
| `/` | 49 | 6.6 s | 1,760 ms |
| `/pricing` | 56 | 7.4 s | 670 ms |
| `/directory` | 58 | 4.6 s | 750 ms |
| `/academy/how-to-setup-an-llc` | 57 | 6.2 s | 930 ms |
| `/stagecraft` | 67 | 4.2 s | 810 ms |

Pages weigh about 1.2 MB with about 260 KB of unused JavaScript. The largest element is a
text paragraph, so the delay is scripts and fonts, not images. `/directory` takes 2.4 to 4.3
seconds before the server answers. Everything else answers in under 1.3 seconds.

**Do.**
1. Run `@next/bundle-analyzer` on the marketing routes and list the biggest client chunks.
2. Keep interactive pieces client-side, but load the ones below the fold with
   `next/dynamic` (for example the deliverable lab, audit and FAQ widgets on the homepage),
   and move static sections to server components.
3. Cache the directory page and listings (`revalidate`), or paginate the query.

**Done when.** Lighthouse mobile performance is at least 75 on `/` and `/pricing`, and
`/directory` answers in under 800 ms. Visible copy does not change.

## WS8. Accessibility (P2)

**Evidence.** Lighthouse accessibility is 95 on `/` and 88 on `/directory` (100 elsewhere).
- `/`: 11 low-contrast labels (11px uppercase text in `#ea580c` at 3.55:1 and `#0891b2` at
  3.68:1, needs 4.5:1). Heading order skips (an `h3` follows the `h1`).
- `/directory`: `#bcbcbc` text on the amber notice (1.83:1), `#15803d` status chips
  (3.47:1), a `<dl>` with invalid children, "Save" buttons below 24px touch size, sort
  buttons whose accessible name does not match their visible text.
- Eight pages have no `h1` (headline is an `h2`): `/start`, `/free`, `/first-session`,
  `/official`, `/label`, `/royalty-check`, `/label/entity`, `/academy/ebooks`.

**Do.** Darken the failing colors to at least 4.5:1, fix heading levels, fix the `dl`,
enlarge the touch targets, match the aria-labels to visible text, change the eight
headlines to `h1`.

**Done when.** Lighthouse accessibility is 100 on `/` and `/directory`, and every sitemap
page has exactly one `h1`.

## WS9. Housekeeping (P3)

- `/api/catalog/upload/complete` logs the AI SDK warning "generateObject is deprecated".
  Move to `generateText` with an output setting.
- The homepage "Contracts" menu item redirects to `/split-sheets`, the same page as "Split
  sheets". Point it at a contracts page or remove one of the two.
- 32 merged or redundant branches remain on GitHub. Patrick deletes them (the command is in
  the session notes) and turns on "Automatically delete head branches".

## WS10. Signed-in smoke tests (P2, needs QA account)

The signed-out test cannot reach the product itself. Add a Playwright suite that runs
against each Vercel preview with a dedicated QA account (credentials as CI secrets, never
in the repo), using Stripe test mode. Cover: sign in, open `/app/home`, one free Artie
message, one playbook run that saves a draft, catalog upload of a small test WAV, EPK build
and PDF export, Stripe checkout reaching the hosted page (no payment), and signing out. The
QA account's data must be clearly test data and must never appear in public pages.

---

## Verified working (no action)

- All 178 sitemap pages return 200. No browser script errors, failed requests or broken
  images. No sideways scroll at 390px.
- All 39 signed-in app routes redirect signed-out visitors to `/login?next=...`.
- Signed-out API calls for private data return 401.
- Security headers, HTTPS and apex redirects are in place.
- Pricing matches across `/pricing` and the MCP `get_pricing` tool: $0, $20, $200, Label
  $25 per seat (waitlist). Paid buttons send signed-out visitors to login, not checkout.
- Public MCP tools (`get_pricing`, `find_skills`, `check_release_readiness`, `list_desks`)
  return correct, scoped answers. `whoami` refuses without sign-in.
- Typecheck and lint pass on `main`.
