# 03 — System Architecture

**Stack:** Next.js 14 App Router on Vercel. Supabase (Postgres + Auth). AI SDK + AI Gateway for chat. Rostr runtime for service execution (mock mode in v1). Vercel Sandbox for Playwright workers (EIN/LLC).

## The three backend layers (build order)

1. **Catalog backend** — the source of truth for the artist's music. Tracks, masters, metadata (ISRC, splits, credits), artwork, lyrics, release status. Built from the `catana` skill. Everything reads from it: the EPK pulls bio + focus track, PRO registration pulls the works, royalty claiming scans it for gaps, the chat agent writes about what's actually in it. Artist uploads once; every service reuses it. Also the stickiness moat — the catalog lives here after the free package.
2. **Chat agent backend** — one conversational agent in `/app` (Rostr runtime, `/api/v1/run`) that executes all services through chat. "Write me 5 posts about my new single" → agent pulls the track from the catalog, generates platform-specific content, offers the video concept next. The service cards on the marketing site are pre-packaged prompts into this same agent. Departments behind it: social content production, EPK/bio generation, outreach sequences, release planning.
3. **Voice/audio platform (future)** — Suno-type AI voice and audio generation: demo vocals, voiceovers, AI-assisted songwriting-to-audio. **Not v1.** Lands as its own pillar once catalog + chat agent are live. The bridge: Songwriting Partner (`songbyrd`) writes the lyrics today; the audio platform sings them tomorrow.

## Data flow

```
Catalog (memory) → Chat agent (hands) → Services / Directory / Academy (surfaces)
```

The catalog is why the agent's output is personal instead of generic — it knows *your* tracks.

## Request flows

- **Marketing pages** (`app/(marketing)`): static/ISR where possible. Academy course bodies are MDX; seed data (`seed-courses.json`: 17 courses / 146 modules with HeyGen video URLs; `seed-directory.json`: 42 listings) loaded at build/seed time.
- **Chat** (`/app`): `/api/chat` → AI SDK + AI Gateway → reads catalog via `/api/catalog`, runs skills through the in-app Rostr v2 harness (`/api/harness/runs`).
- **Skill runs**: `/api/harness/runs` (reserve) → `/api/harness/runs/{runId}/execute` (metered, verified). The external rostr-platform runtime is retired; `/api/services/run` returns 410.
- **Directory search**: `/api/directory` → Supabase; anon gets the `directory_listings_public` view (no contact columns); authenticated gets full table. Export: `/api/directory/export` → Stripe entitlement check → CSV stream.
- **Free package** (`/free`): EIN/LLC steps run Playwright workers server-side (Vercel Sandbox or small worker) against IRS.gov and Secretary of State sites, during IRS hours. Agent fills, artist reviews and submits.

## Supabase schema (v1 tables/views)

- `courses`, `course_modules`, `course_progress`, `visitors`
- `directory_listings` (fields: name, category, city/market, contact email/phone, website/playlist URL, genres, audience/reach, verified badge, claimed profile; plus `verification_status`, `last_verified_at`, `bounce_count`)
- `directory_listings_public` view (no contact columns — anon read)
- `directory_lists`, `directory_list_items` (per-user saved lists)
- `catalog_tracks` (+ masters, metadata, artwork, lyrics, release status)
- Auth: magic link (Supabase Auth). Anonymous progress in localStorage + visitor ID, synced on signup.

## Verify + update pipeline (directory)

`scripts/verify-directory.py` — `verify` (rolling batches: email syntax + MX check, URL liveness; writes `verification_status`/`last_verified_at`), `ingest` (dedupe + upsert new sources), `report` (health stats per category). Runs on a schedule.

## PII RULE — prominent

**Free-package flows NEVER store SSN or raw PII server-side.** The EIN step collects the SSN per session only, uses it to fill the IRS form the artist reviews, then shreds it after submission. No SSN in logs, databases, caches, or analytics. This is non-negotiable and must survive every future refactor.

## Analytics

PostHog funnel: visited → watched → checked → saved → signed up (per course), plus free-package start → complete → account created.
