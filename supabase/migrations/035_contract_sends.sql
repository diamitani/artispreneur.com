-- 035: WS10 contract sends (open-source e-sign, DocuSeal primary).
--
-- One row per send-for-signature request created through
-- lib/contracts/provider.ts and recorded by lib/contracts/send-flow.ts.
-- The signed PDF reference and the provider audit trail (timestamps,
-- signer emails, IPs as provided by the provider) live on this row.
-- The Vault contract itself stays in artist_contracts (024): on
-- completion the linked row is marked signed and its inputs jsonb gains
-- an "esign" summary. The catalog spine writeback uses the fields that
-- already exist on catalog_splits (009): signature_status and signed_at.
--
-- Access model matches 028 and 032: RLS on, no policies, grants revoked
-- from anon and authenticated. Only service-role server routes read and
-- write, and every query is scoped to the signed-in user id in code.
-- Purely additive and idempotent. Production applies this by hand
-- (Patrick). Until it is applied, all WS10 code fails graceful.
--
-- Note on numbering: WS9-prep proposed 035 for a registrations table.
-- This file takes 035 for contract sends per the WS10 brief; the
-- registrations proposal must renumber when WS9 builds it.

create table if not exists public.contract_sends (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  vault_contract_id uuid references public.artist_contracts (id) on delete set null,
  track_id uuid references public.catalog_tracks (id) on delete set null,
  template_slug text not null check (char_length(template_slug) between 2 and 80),
  title text not null check (char_length(title) between 1 and 200),
  provider text not null default 'docuseal' check (char_length(provider) between 1 and 40),
  stub boolean not null default false,
  envelope_id text not null unique,
  status text not null default 'pending' check (status in (
    'pending', 'signed', 'declined', 'expired', 'failed'
  )),
  signers jsonb not null default '[]'::jsonb,
  signed_count int not null default 0 check (signed_count >= 0),
  total_count int not null default 0 check (total_count >= 0),
  splits_total_percent numeric(6,2),
  signed_pdf_url text,
  audit_trail jsonb not null default '[]'::jsonb,
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contract_sends_user_idx
  on public.contract_sends (user_id, created_at desc);

create index if not exists contract_sends_track_idx
  on public.contract_sends (track_id)
  where track_id is not null;

alter table public.contract_sends enable row level security;
revoke all on public.contract_sends from public, anon, authenticated;
grant select, insert, update, delete on public.contract_sends to service_role;

comment on table public.contract_sends is
  'WS10: e-sign sends (DocuSeal). Server-only (service role); every query is scoped by user_id in the API route. Signed PDF reference and provider audit trail live here; the Vault contract is artist_contracts.';
