# Product Spec — Artispreneur Redesign

## Technology stack (as installed — see `package.json`)
Next.js 14 App Router · React 18 · TypeScript · Tailwind 3 · Phosphor icons · Supabase
(Auth, Postgres, Storage, RLS) · Vercel AI SDK v7 + AI Gateway · Vercel Sandbox ·
Stripe + RevenueCat · Resend · Sentry · PostHog · zod. No new runtime dependencies are
needed for Phases 1–2.

## Database

### Existing tables (20 migrations, RLS enabled 34 times)
`profiles` (tier, intake) · `artist_assets` · `project_workspaces` · `epk_packages` ·
`desks`, `desk_conversations`, `desk_messages`, `desk_items`, `desk_feedback` ·
`catalog_tracks`, `catalog_assets`, `catalog_splits`, `catalog_dsp_sync` ·
`directory_listings`, `directory_lists` · `products`, `purchases`, `service_previews`,
`service_runs`, `stripe_events`, `token_budgets` · `courses`, `course_progress`,
`academy_*` · `rag_chunks` · `rostr_*` · `agent_feedback` · `waitlist_leads`, `visitors`.

### New for the redesign (migration `019_library.sql`, Phase 2)
One library for every output type, with versions, so "updates available" and sharing work
the same way for EPKs, documents and videos.

```sql
create table public.outputs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  skill_slug text not null,                 -- e.g. 'create-an-epk'
  kind text not null check (kind in ('epk','document','video','sub_agent','csv')),
  title text not null,
  current_version int not null default 1,
  readiness_score int check (readiness_score between 0 and 100),
  facts_hash text,                          -- hash of record facts used; mismatch = update available
  share_slug text unique,                   -- null = private
  view_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.output_versions (
  output_id uuid not null references public.outputs on delete cascade,
  version int not null,
  payload jsonb not null,                   -- the package (EPK) or document body
  created_at timestamptz not null default now(),
  primary key (output_id, version)
);
create index outputs_user_updated on public.outputs (user_id, updated_at desc);
alter table public.outputs enable row level security;
alter table public.output_versions enable row level security;
create policy "own outputs" on public.outputs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own versions" on public.output_versions for all
  using (exists (select 1 from public.outputs o where o.id = output_id and o.user_id = auth.uid()))
  with check (exists (select 1 from public.outputs o where o.id = output_id and o.user_id = auth.uid()));
```
Backfill: copy `epk_packages` and `desk_items` rows into `outputs` + version 1. Keep the old
tables read-only for one release, then retire.

Relationships: `auth.users` 1:1 `profiles` · 1:N `outputs` · `outputs` 1:N `output_versions`.

## The skill contract (makes "skills must load" checkable)
Every skill in `lib/skills/catalog.ts` must satisfy:
```ts
interface SkillPackage {
  slug: string;            // matches a product in lib/products.ts
  desk: DeskKind;          // which agent runs it
  inputs: string[];        // what to ask (form fields)
  deliverables: string[];  // what gets saved
  playbook: string;        // ≥ 200 chars of agent instructions
  tools: SkillTool[];      // allowlisted tools only
  starter: string;         // first message in chat
  // Phase 1 additions:
  output?: "epk" | "document" | "video" | "sub_agent";
  preview?: string;        // path to a sample output for the marketplace card
  fixture?: string;        // sample artist id used by the end-to-end runner
}
```
Checked by `tests/skills-load.test.ts` (runs in CI). Access is decided by one pure rule,
`lib/skills/access-rules.ts`, shared by billing and chat.

## API endpoints (new)
| Method | Route | Purpose | Auth |
|---|---|---|---|
| GET | `/api/library` | List outputs (filter by kind, skill) | Owner |
| GET | `/api/library/[id]` | One output + versions | Owner |
| POST | `/api/library/[id]/update` | Rebuild from current record facts → new version | Owner |
| POST | `/api/library/[id]/share` | Create/remove `share_slug` | Owner |
| GET | `/s/[shareSlug]` | Public view; increments `view_count` | Public |

All validate input with zod, check `auth.uid()`, and are rate-limited.

## Components
- **Pages:** Home, Workspace (tabs), Marketplace, Marketplace run page, Library item, Chat, Settings.
- **Shared:** `SkillCard` (preview image, time, inputs, price, Run), `LivePreview` (iframe `sandbox=""`,
  as in the EPK wizard), `ReadinessBar`, `NextActions`, `VersionList`, `ShareDialog`.
- **UI:** existing `components/ui` + tokens in `app/globals.css`.

## State management
Server components by default; client components only for forms, previews and chat.
Library and record reads go through server routes (RLS + service checks).

## Authentication flow
Sign up (Supabase Auth) → profile row via trigger → cookie session (`@supabase/ssr`) →
`middleware.ts` protects `/app/*` → redirect to `/app/home`.

## Environment variables
See `/.env.example` (27 variables: Supabase, AI Gateway, Stripe, Sentry, PostHog, Catana,
Composio, ROSTR, RAG). No new variables are needed for Phases 1–2.

## Security considerations
RLS on every table above; public share pages read through a server route that selects only
`share_slug`-matched rows; EPK HTML is escaped and previews render in `sandbox=""` iframes;
https-only links; webhooks verify signatures (already true).
