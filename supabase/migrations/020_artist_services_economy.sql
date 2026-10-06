-- 020_artist_services_economy.sql — Artispreneur Music Industry Services & Creator Economy
--
-- This migration powers the two-sided music industry marketplace where artists,
-- beat producers, session instrumentalists, mixing engineers, and recording studios
-- list their rates, book sessions, and monetize creative services via Stripe Connect.

create table if not exists public.artist_services (
  id                      uuid          primary key default gen_random_uuid(),
  user_id                 text          not null,   -- seller platform user_id (matches profiles.user_id)
  stripe_account_id       text          not null,   -- connected account acct_... receiving payouts
  title                   text          not null,   -- e.g. "Lead Electric Guitar Solo & Rhythm Stems"
  category                text          not null check (category in ('features', 'beats', 'session_musician', 'studio_booking', 'audio_engineering', 'collaboration')),
  subcategory             text          not null,   -- e.g. 'guitar', 'vocals', 'mixing', 'beat_lease', 'studio_time'
  description             text          not null,
  price_cents             int           not null check (price_cents > 0), -- e.g. 25000 = $250.00
  currency                text          not null default 'usd',
  pricing_unit            text          not null default 'fixed' check (pricing_unit in ('fixed', 'per_hour', 'per_day', 'per_track', 'per_verse')),
  turnaround_days         int           not null default 3,
  revisions_included      int           not null default 2,
  audio_sample_url        text,                     -- preview audio demo
  cover_image_url         text,                     -- service cover art
  deliverables            jsonb         not null default '["24-bit 48kHz WAV", "Dry & Wet Stems"]'::jsonb,
  requirements_prompt     text          default 'Please provide track BPM, Key, audio reference, and creative notes.',
  split_sheet_percentage  numeric(5,2)  default 0.00, -- optional default master/composition split
  location                text,                     -- physical studio location (e.g. "Los Angeles, CA" or "Remote / Worldwide")
  is_active               boolean       not null default true,
  created_at              timestamptz   not null default now(),
  updated_at              timestamptz   not null default now()
);

create index if not exists artist_services_user_id_idx on public.artist_services (user_id);
create index if not exists artist_services_category_idx on public.artist_services (category);
create index if not exists artist_services_stripe_account_id_idx on public.artist_services (stripe_account_id);
create index if not exists artist_services_active_idx on public.artist_services (is_active);

alter table public.artist_services enable row level security;

-- Anyone can browse active services in the public marketplace
drop policy if exists artist_services_public_read on public.artist_services;
create policy artist_services_public_read
  on public.artist_services for select
  using (is_active = true or auth.uid()::text = user_id);

-- Artists can create and edit their own services
drop policy if exists artist_services_manage_own on public.artist_services;
create policy artist_services_manage_own
  on public.artist_services for all
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

-- Service Orders Table
create table if not exists public.service_orders (
  id                        uuid          primary key default gen_random_uuid(),
  service_id                uuid          references public.artist_services(id) on delete set null,
  seller_user_id            text          not null,
  seller_stripe_account_id  text          not null,
  buyer_user_id             text,                   -- optional if guest buyer
  buyer_email               text          not null,
  buyer_name                text,
  stripe_session_id         text          not null unique,
  stripe_payment_intent_id  text,
  amount_cents              int           not null check (amount_cents > 0),
  platform_fee_cents        int           not null default 0,
  currency                  text          not null default 'usd',
  status                    text          not null default 'pending_brief' check (status in ('pending_brief', 'in_progress', 'delivered', 'completed', 'refunded', 'disputed')),
  project_brief             jsonb         default '{}'::jsonb, -- { bpm, key, instructions, stemsUrl }
  delivery_files            jsonb         default '[]'::jsonb, -- [ { name, url, format } ]
  delivery_notes            text,
  split_sheet_agreed        boolean       not null default false,
  created_at                timestamptz   not null default now(),
  updated_at                timestamptz   not null default now()
);

create index if not exists service_orders_seller_idx on public.service_orders (seller_user_id);
create index if not exists service_orders_buyer_idx on public.service_orders (buyer_user_id);
create index if not exists service_orders_session_idx on public.service_orders (stripe_session_id);

alter table public.service_orders enable row level security;

-- Sellers and buyers can view their own orders
drop policy if exists service_orders_read_parties on public.service_orders;
create policy service_orders_read_parties
  on public.service_orders for select
  using (auth.uid()::text = seller_user_id or auth.uid()::text = buyer_user_id);

-- Service role has full permissions (webhooks)
drop policy if exists service_orders_service_role on public.service_orders;
create policy service_orders_service_role
  on public.service_orders for all
  using (true)
  with check (true);

comment on table public.artist_services is 'Marketplace listings for music industry features, session musicians, beat production, and studio bookings.';
comment on table public.service_orders is 'Direct charge orders and milestone tracking for artist creative services.';
