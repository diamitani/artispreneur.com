# 05 — Roadmap

**Patrick-gated items** (need his action/keys) are marked 🔑.

## Phase 0 — v1 scaffold (this branch: `scaffold/v1`)

- Next.js 14 App Router: `app/(marketing)` + `app/(app)` shells
- All routes stubbed: `/`, `/academy`, `/academy/[slug]`, `/directory`, `/services`, `/services/[slug]`, `/free`, `/app`
- API stubs: `/api/health`, `/api/chat`, `/api/catalog`, `/api/services/run`, `/api/directory`, `/api/directory/export`
- Design tokens in CSS variables (editorial vs noir — see `06-design-direction.md`)
- Seed-data loading path: `seed-courses.json` (17 courses / 146 modules), `seed-directory.json` (42 listings)
- These docs

## Phase 1 — Marketing surfaces + Academy content

- Homepage (hero, three paths, free-package CTA) — final copy is Patrick's to redline
- Academy index + course detail (video hero, MDX body, checklist rail, progress bar, "Don't want to DIY?" cards)
- MDX article body written per course (17)
- Services index + detail (Preview / Use now / Save to workspace cards)
- `/free` free-package page + guided flow UI (EIN/LLC workers land in Phase 3)

## Phase 2 — Supabase wiring 🔑

- 🔑 **Patrick:** create Supabase project + hand over URL/keys
- Tables: courses, course_modules, course_progress, visitors, directory_listings (+ verification fields), directory_lists, directory_list_items, catalog_tracks
- `directory_listings_public` view (no contact columns) for anon tier
- Supabase Auth (magic link); anonymous localStorage + visitor ID sync on signup
- Seed scripts from `seed-courses.json` / `seed-directory.json`
- `scripts/verify-directory.py` — verify / ingest / report pipeline on a schedule
- Second extraction pass on the starter pack's Contact Directories subfolders for more listings

## Phase 3 — Stripe + payments 🔑

- 🔑 **Patrick:** Stripe keys (test → live)
- EPK Builder $29 one-time purchase
- Directory CSV export entitlement at `/api/directory/export` (paid tier — export is paid, always; final pricing TBD)
- Free browse-50 / Pro $29.99/mo / $49 one-time-export were his page's tiers — confirm final pricing before wiring
- PostHog funnel: visited → watched → checked → saved → signed up

## Phase 4 — EIN/LLC Playwright workers

- Playwright workers server-side (Vercel Sandbox or small worker) driving IRS.gov/applyein (during IRS hours: Mon–Fri 6am–1am ET, Sat 6am–9pm, Sun 6pm–midnight) and Secretary of State sites
- Agent fills, artist reviews and submits; **PII rule enforced — collect per session, shred after, never store SSN server-side**
- Guided entity choice (LLC vs sole prop), bank-checklist, PRO walkthrough, track claiming
- Account creation as the package endpoint → powers workspace

## Phase 5 — Catalog backend + chat agent

- Catalog backend (Catana skill): tracks, masters, metadata (ISRC/splits/credits), artwork, lyrics, release status
- `/app` wired to Rostr runtime (`/api/v1/run`) — one conversational agent executing all services via chat; service cards = pre-packaged prompts
- Start with social content production (posts, captions, threads, DM playbooks, video concepts)
- Catalog becomes the personalization layer: agent knows *your* tracks

## Phase 6 — Voice/audio platform (future, out of v1)

- Suno-type AI voice/audio: demo vocals, voiceovers for social content, AI-assisted songwriting-to-audio
- Lands as its own pillar once catalog + chat agent are live
- Bridge: Songwriting Partner (`songbyrd`) writes lyrics today; the audio platform sings them tomorrow

## Ongoing / gated

- 🔑 **Production deploys:** Vercel production project + domain wiring (Patrick's DNS)
- 🔑 **Rostr model key:** ships in mock mode until Patrick adds it (Secure Vault)
- Voice/audio platform keys when Phase 6 begins
