-- 024: The Artist Vault — contracts.
--
-- Brings the Contract Agent into Artispreneur. Three pieces:
--   1. profiles.business_identity  legal name, company, address, PRO/IPI...
--                                  saved once, pre-fills every contract.
--   2. artist_contracts            each artist's private contracts (drafts,
--                                  finals, signed copies).
--   3. artist_contract_events      audit log: who created, edited, viewed,
--                                  downloaded or uploaded what, and when.
-- Plus a private storage bucket for signed PDFs.
--
-- Purely additive: no existing column or table is changed. Idempotent.
-- Access model matches 015_artist_assets / 021_artist_contacts: RLS on, NO
-- policies, grants revoked from anon and authenticated. Only authenticated
-- server routes (service role) read and write, and every query is scoped to
-- the signed-in user's id in code. Contracts are never added to agent chat
-- context automatically.
--
-- Run once in the Supabase SQL editor.

-- 1. Business identity on the artist record ---------------------------------
alter table public.profiles
  add column if not exists business_identity jsonb not null default '{}'::jsonb;

comment on column public.profiles.business_identity is
  'The Artist Vault: legal/business facts that pre-fill contracts (legalName, entityName, address, proAffiliation, ipi...). Server-only.';

-- 2. Contracts -----------------------------------------------------------------
create table if not exists public.artist_contracts (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  -- Library template id (content/contracts/library.json), e.g. 'split-sheet'.
  template_id text not null check (char_length(template_id) between 2 and 80),
  title text not null check (char_length(title) between 1 and 200),
  status text not null default 'draft' check (status in (
    'draft', 'final', 'sent', 'signed', 'archived'
  )),
  counterparty_name text check (counterparty_name is null or char_length(counterparty_name) <= 200),
  -- Optional link to the catalog track this contract covers (split sheets, licenses).
  track_id uuid references public.catalog_tracks (id) on delete set null,
  -- Everything the draft was built from: side, identity snapshot, terms, answers, splits.
  inputs jsonb not null default '{}'::jsonb,
  body text not null check (char_length(body) <= 400000),
  -- Signed copy (PDF/image) in the private 'artist-contracts' bucket.
  signed_file_path text unique,
  signed_file_name text,
  signed_at timestamptz,
  -- Key dates the Vault can watch later (renewals, expiries).
  effective_date date,
  expires_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists artist_contracts_user_idx
  on public.artist_contracts (user_id, updated_at desc);

create index if not exists artist_contracts_track_idx
  on public.artist_contracts (track_id)
  where track_id is not null;

alter table public.artist_contracts enable row level security;
revoke all on public.artist_contracts from anon, authenticated;

comment on table public.artist_contracts is
  'The Artist Vault: private contracts per artist. Server-only (service role); every query is scoped by user_id in the API route.';

-- 3. Audit log -----------------------------------------------------------------
create table if not exists public.artist_contract_events (
  id bigint generated always as identity primary key,
  contract_id uuid not null references public.artist_contracts (id) on delete cascade,
  user_id text not null,
  action text not null check (action in (
    'created', 'edited', 'status_changed', 'ai_drafted', 'downloaded',
    'signed_uploaded', 'signed_downloaded', 'signed_removed'
  )),
  detail text check (detail is null or char_length(detail) <= 300),
  created_at timestamptz not null default now()
);

create index if not exists artist_contract_events_contract_idx
  on public.artist_contract_events (contract_id, created_at desc);

alter table public.artist_contract_events enable row level security;
revoke all on public.artist_contract_events from anon, authenticated;

comment on table public.artist_contract_events is
  'The Artist Vault: append-only audit log for contracts. Server-only.';

-- 4. Private bucket for signed copies -----------------------------------------
-- No storage.objects policies: only the service role uploads, and downloads
-- go through short-lived signed URLs issued after an ownership check.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'artist-contracts',
  'artist-contracts',
  false,
  15728640,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;
