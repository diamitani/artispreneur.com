-- 007_billing.sql — Stripe billing catalog + purchase ledger (Phase 1 "Real money")
--
-- Tables:
--   products        — billable catalog: the 33 marketplace skills (one-time)
--                     plus the All-Access ($9.99/mo) and Label ($99/mo per
--                     artist seat) subscriptions. Publicly readable
--                     so the storefront can render prices; writes are service-role
--                     only and happen via scripts/sync-stripe-products.ts.
--   purchases       — one row per completed checkout (Stripe Checkout Session),
--                     written by the webhook handler with the service-role client.
--   stripe_events   — idempotency ledger for incoming Stripe webhooks
--                     (event_id PK prevents double-processing).
--   service_previews — per-(user, product) free-preview usage counters,
--                     incremented server-side.
--
-- NOTE: 004_rls_hardening.sql exists in this repo but has NOT been applied to
-- the live DB yet (pending the Supabase key rotation) — do NOT touch 004 here.
-- The profiles ALTER below is deliberately written with IF NOT EXISTS so it
-- stays safe to re-run before/after 004 is applied.

-- ---------------------------------------------------------------- products

create table if not exists public.products (
  slug            text        primary key,
  name            text        not null,
  department      text        not null,
  group_name      text        not null,
  billing_model   text        not null check (billing_model in ('one-time', 'subscription')),
  stripe_price_id text,                                   -- filled by scripts/sync-stripe-products.ts
  amount_cents    int         not null check (amount_cents >= 0),
  currency        text        not null default 'usd',
  credit_cost     int,                                    -- optional AI-credit cost; null = not credit-based
  blurb           text        not null
);

alter table public.products enable row level security;

-- Public catalog: anyone (including anonymous storefront visitors) can read it.
drop policy if exists products_public_read on public.products;
create policy products_public_read
  on public.products for select
  using (true);

comment on table public.products is 'Billable catalog for Stripe checkout. Public read; writes are service-role only.';

-- Seed: 33 marketplace skills from lib/content.ts MARKETPLACE_GROUPS
-- (frozen 2026-09-12; the 34th, music-contract-agent, is TBD).
insert into public.products (slug, name, department, group_name, billing_model, amount_cents, blurb) values
  ('create-an-epk',                 'EPK Builder',          'Brand & Identity',      'Studio',             'one-time', 2900, 'Full media kit: bio, focus track + links, photos, tech rider stub, one-sheet.'),
  ('create-an-artist-bio',          'Artist Bio Writer',    'Brand & Identity',      'Studio',             'one-time', 1200, '50, 150, and 400-word bios — one story, every format.'),
  ('create-brand-logo',             'Brand Logo',           'Brand & Identity',      'Studio',             'one-time', 1900, 'Wordmark and lockup brief for your artist brand.'),
  ('write-brand-guidelines',        'Brand Guidelines',     'Brand & Identity',      'Studio',             'one-time', 2900, 'Voice, palette, type, and merch rules — your brand bible.'),
  ('create-split-sheet-agreement',  'Split Sheet Agreement','Business & Legal',      'Contracts',          'one-time', 1900, 'Writer and producer splits, documented right.'),
  ('license-music',                 'Music Licensing Brief','Business & Legal',      'Contracts',          'one-time', 1900, 'Sync and license brief, ready to send.'),
  ('get-ein',                       'EIN Registration',     'Business & Legal',      'Legal entity',       'one-time', 1900, 'Federal employer ID — the IRS charges nothing, we do the paperwork with you.'),
  ('create-llc',                    'LLC Formation',        'Business & Legal',      'Legal entity',       'one-time', 4900, 'Your LLC filing in motion, state fees only.'),
  ('create-c-corp',                 'C-Corp Formation',     'Business & Legal',      'Legal entity',       'one-time', 7900, 'Incorporate as a C-corp, done right.'),
  ('open-business-bank-account',    'Business Bank Account','Business & Legal',      'Finance',            'one-time', 1200, 'Bank-ready checklist and setup walkthrough.'),
  ('manage-business-expenses',      'Expense Manager',      'Business & Legal',      'Finance',            'one-time', 1500, 'Track every dollar your music business spends.'),
  ('file-business-taxes',           'Business Tax Filing',  'Business & Legal',      'Finance',            'one-time', 4900, 'File your business taxes without the headache.'),
  ('track-royalties-on-dsps',       'Royalty Tracker',      'Business & Legal',      'Finance',            'one-time', 2500, 'Track royalties across every streaming platform.'),
  ('write-a-business-plan',         'Business Plan',        'Business & Legal',      'Finance',            'one-time', 3900, 'A real plan for your music business.'),
  ('register-with-pro',             'PRO Registration',     'Release & Distribution','Publishing & PRO',   'one-time', 1500, 'ASCAP, BMI, or SESAC — set up right the first time.'),
  ('register-tracks-with-pro',      'Track Registration',   'Release & Distribution','Publishing & PRO',   'one-time', 1900, 'Register your works so royalties find you.'),
  ('claim-tracks-with-pro',         'Unclaimed Royalties',  'Release & Distribution','Publishing & PRO',   'one-time', 1500, 'Claim the royalties already owed to you.'),
  ('set-up-dsp',                    'DSP Setup',            'Release & Distribution','Release & DSP',      'one-time', 1500, 'Get your artist profiles live everywhere.'),
  ('release-music-with-dsp',        'Release Engine',       'Release & Distribution','Release & DSP',      'one-time', 2900, 'Rollout plan plus a drop-week checklist that actually ships.'),
  ('extract-metadata-from-track',   'Metadata Extractor',   'Content & Creation',    'Catalogue',          'one-time',  900, 'Pull clean metadata from any track.'),
  ('transcribe-lyrics',             'Lyric Transcriber',    'Content & Creation',    'Catalogue',          'one-time',  900, 'Accurate lyric transcription from your audio.'),
  ('upload-track-to-catalogue',     'Catalog Upload',       'Content & Creation',    'Catalogue',          'one-time',  900, 'Get your track into your catalog, properly tagged.'),
  ('create-content-calendar',       'Content Calendar',     'Promotion & PR',        'Content & marketing','one-time', 1500, 'A posting plan that keeps you consistent.'),
  ('generate-social-media-content', 'Social Content Pack',  'Promotion & PR',        'Content & marketing','one-time', 1500, 'Posts written in your voice, ready to publish.'),
  ('create-lyric-video',            'Lyric Video',          'Promotion & PR',        'Content & marketing','one-time', 1900, 'A lyric video for your next release.'),
  ('write-music-video-treatment',   'Video Treatment',      'Promotion & PR',        'Content & marketing','one-time', 2500, 'A shoot-ready treatment for your music video.'),
  ('upload-music-video-to-youtube', 'YouTube Upload',       'Promotion & PR',        'Content & marketing','one-time', 1200, 'Your video live on YouTube, optimized.'),
  ('analyze-social-media-engagement','Engagement Audit',    'Promotion & PR',        'Content & marketing','one-time', 1900, 'See what''s working and what to fix.'),
  ('create-merch-designs',          'Merch Designs',        'Content & Creation',    'Merch',              'one-time', 2500, 'Merch your fans actually want to wear.'),
  ('set-up-merch-drop-shipping',    'Merch Fulfillment',    'Content & Creation',    'Merch',              'one-time', 2500, 'Print-on-demand merch with zero inventory.'),
  ('add-music-to-collaborative-playlist','Playlist Pitching','Promotion & PR',      'Outreach',           'one-time', 1500, 'Get your music onto collaborative playlists.'),
  ('build-an-agent',                'Build an Agent',       'Content & Creation',    'Meta',               'one-time', 2900, 'Build your own AI agent on the platform.'),
  ('build-a-skill',                 'Build a Skill',        'Content & Creation',    'Meta',               'one-time', 1900, 'Turn your workflow into a sellable skill.'),
  -- Subscriptions — Patrick's locked pricing (2026-09-18):
  -- All-Access $9.99/mo, Label $99/mo per artist seat. Token usage billed at cost on top.
  ('all-access',                'All-Access',           'Subscriptions',         'Subscriptions',        'subscription', 999,  'Unlimited runs of every Artist Shop skill and all 7 AI managers. $9.99/mo. Token usage billed at cost on top.'),
  ('label',                     'Label',                'Subscriptions',         'Subscriptions',        'subscription', 9900, 'Multi-artist roster dashboard, team seats, consolidated royalty analytics. $99/mo per artist seat. Token usage billed at cost on top.')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------- purchases

create table if not exists public.purchases (
  id                      uuid        primary key default gen_random_uuid(),
  user_id                 text        not null,   -- matches profiles.user_id (text)
  product_slug            text        not null references public.products(slug),
  stripe_session_id       text        not null unique,
  stripe_payment_intent_id text,
  amount_cents            int         not null check (amount_cents >= 0),
  currency                text        not null default 'usd',
  status                  text        not null default 'completed',
  created_at              timestamptz not null default now()
);

create index if not exists purchases_user_id_idx on public.purchases (user_id);

alter table public.purchases enable row level security;

-- Users see only their own purchase history; rows are written by the
-- webhook handler via the service-role client.
drop policy if exists purchases_read_own on public.purchases;
create policy purchases_read_own
  on public.purchases for select
  using (auth.uid()::text = user_id);

comment on table public.purchases is 'One row per completed Stripe Checkout Session. Users read own rows; writes are service-role only.';

-- ------------------------------------------------------------ stripe_events

create table if not exists public.stripe_events (
  event_id    text        primary key,   -- Stripe evt_... id; prevents double-processing
  type        text        not null,
  received_at timestamptz not null default now()
);

alter table public.stripe_events enable row level security;
-- No policies: only the service-role client (webhook handler) reads/writes.

comment on table public.stripe_events is 'Idempotency ledger for incoming Stripe webhooks. Service-role only.';

-- ---------------------------------------------------------- service_previews

create table if not exists public.service_previews (
  user_id      text        not null,   -- matches profiles.user_id (text)
  product_slug text        not null references public.products(slug),
  used_count   int         not null default 0 check (used_count >= 0),
  updated_at   timestamptz not null default now(),
  primary key (user_id, product_slug)
);

alter table public.service_previews enable row level security;

-- Users can read their own preview usage; increments happen server-side
-- via the service-role client.
drop policy if exists service_previews_read_own on public.service_previews;
create policy service_previews_read_own
  on public.service_previews for select
  using (auth.uid()::text = user_id);

comment on table public.service_previews is 'Per-(user, product) free-preview usage counters. Users read own; writes are service-role only.';

-- ------------------------------------------------------------------ profiles

-- Subscription linkage for the profiles entitlement model (is_pro stays the
-- access source of truth; these columns record the Stripe subscription behind it).
-- 004_rls_hardening.sql is NOT yet applied to the live DB (pending key
-- rotation); this ALTER intentionally does not touch 004.
alter table public.profiles
  add column if not exists subscription_status text,
  add column if not exists stripe_subscription_id text;
