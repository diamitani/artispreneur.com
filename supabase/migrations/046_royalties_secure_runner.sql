-- 046: Secure sensitive-data tokens (SSN/TIN), saved card references, royalty
-- portal runs and an append-only audit log.
--
-- Security model (docs: artispreneur-agent-standard/UPDATE-2026-11.md):
--  * SSN/ITIN/EIN plaintext never reaches the database. The app encrypts it
--    with AES-256-GCM (SENSITIVE_DATA_KEY, server env only) and stores that
--    envelope in Supabase Vault, which encrypts it again with the project
--    root key (kept outside the database). Rows here hold only a token,
--    the kind and the last 4 digits.
--  * Vault access goes through SECURITY DEFINER functions executable by
--    service_role only. Every resolve is logged to sensitive_access_log.
--  * Cards: Stripe holds the card (SetupIntent via Checkout setup mode). We
--    keep the PaymentMethod id, brand and last 4 only.
--  * royalty_runs: the confirmed plan hash gates any submit.
--
-- Requires the Vault extension (enabled by default on Supabase projects:
-- Database → Extensions → supabase_vault). Idempotent. Apply by hand (Patrick).

create extension if not exists supabase_vault with schema vault;

-- ---------------------------------------------------------------------------
-- Sensitive tokens (metadata only; secret lives in vault.secrets)
-- ---------------------------------------------------------------------------
create table if not exists public.sensitive_tokens (
  token            text        primary key check (token ~ '^tok_[a-f0-9]{32}$'),
  user_id          uuid        not null references auth.users(id) on delete cascade,
  kind             text        not null check (kind in ('ssn','itin','ein')),
  last4            text        not null check (last4 ~ '^[0-9]{4}$'),
  label            text,
  vault_secret_id  uuid        not null,
  created_at       timestamptz not null default now(),
  last_used_at     timestamptz,
  deleted_at       timestamptz
);
create index if not exists sensitive_tokens_user on public.sensitive_tokens (user_id) where deleted_at is null;
alter table public.sensitive_tokens enable row level security;
revoke all on public.sensitive_tokens from public, anon, authenticated;
grant select on public.sensitive_tokens to service_role;

create table if not exists public.sensitive_access_log (
  id          bigserial   primary key,
  token       text        not null,
  user_id     uuid        not null,
  purpose     text        not null,
  accessed_at timestamptz not null default now()
);
alter table public.sensitive_access_log enable row level security;
revoke all on public.sensitive_access_log from public, anon, authenticated;
grant select, insert on public.sensitive_access_log to service_role;
grant usage on sequence public.sensitive_access_log_id_seq to service_role;

-- Store: called by /api/secure/tax-id with the app-encrypted envelope.
create or replace function public.secure_put_secret(
  p_user_id uuid, p_token text, p_kind text, p_last4 text, p_label text, p_ciphertext text
) returns table (token text, created_at timestamptz)
language plpgsql security definer set search_path = public, vault as $$
#variable_conflict use_column
declare v_id uuid;
begin
  if p_ciphertext !~ '^v1\.' then raise exception 'envelope_required'; end if;
  v_id := vault.create_secret(p_ciphertext, p_token, 'artispreneur sensitive token');
  insert into public.sensitive_tokens (token, user_id, kind, last4, label, vault_secret_id)
  values (p_token, p_user_id, p_kind, p_last4, p_label, v_id);
  return query select p_token, now();
end $$;

-- Resolve: called only by the portal runner at fill time. Logged.
create or replace function public.secure_resolve_secret(
  p_user_id uuid, p_token text, p_purpose text
) returns table (kind text, ciphertext text)
language plpgsql security definer set search_path = public, vault as $$
#variable_conflict use_column
begin
  insert into public.sensitive_access_log (token, user_id, purpose) values (p_token, p_user_id, left(p_purpose, 120));
  update public.sensitive_tokens set last_used_at = now()
    where sensitive_tokens.token = p_token and user_id = p_user_id and deleted_at is null;
  return query
    select t.kind, d.decrypted_secret
    from public.sensitive_tokens t
    join vault.decrypted_secrets d on d.id = t.vault_secret_id
    where t.token = p_token and t.user_id = p_user_id and t.deleted_at is null;
end $$;

-- Delete: removes the Vault secret, keeps a tombstone row for the audit trail.
create or replace function public.secure_delete_secret(p_user_id uuid, p_token text)
returns boolean language plpgsql security definer set search_path = public, vault as $$
declare v_id uuid;
begin
  select vault_secret_id into v_id from public.sensitive_tokens
    where token = p_token and user_id = p_user_id and deleted_at is null;
  if v_id is null then return false; end if;
  delete from vault.secrets where id = v_id;
  update public.sensitive_tokens set deleted_at = now() where token = p_token;
  return true;
end $$;

revoke all on function public.secure_put_secret(uuid, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.secure_resolve_secret(uuid, text, text) from public, anon, authenticated;
revoke all on function public.secure_delete_secret(uuid, text) from public, anon, authenticated;
grant execute on function public.secure_put_secret(uuid, text, text, text, text, text) to service_role;
grant execute on function public.secure_resolve_secret(uuid, text, text) to service_role;
grant execute on function public.secure_delete_secret(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- Saved card references (Stripe holds the card)
-- ---------------------------------------------------------------------------
create table if not exists public.payment_method_refs (
  id                        uuid        primary key default gen_random_uuid(),
  user_id                   uuid        not null references auth.users(id) on delete cascade,
  stripe_customer_id        text        not null,
  stripe_payment_method_id  text        not null unique check (stripe_payment_method_id ~ '^pm_'),
  brand                     text,
  last4                     text        check (last4 is null or last4 ~ '^[0-9]{4}$'),
  exp_month                 int,
  exp_year                  int,
  created_at                timestamptz not null default now(),
  deleted_at                timestamptz
);
create index if not exists payment_method_refs_user on public.payment_method_refs (user_id) where deleted_at is null;
alter table public.payment_method_refs enable row level security;
revoke all on public.payment_method_refs from public, anon, authenticated;
grant select, insert, update on public.payment_method_refs to service_role;

-- ---------------------------------------------------------------------------
-- Royalty portal runs + audit log
-- ---------------------------------------------------------------------------
create table if not exists public.royalty_runs (
  id            uuid        primary key default gen_random_uuid(),
  user_id       uuid        not null references auth.users(id) on delete cascade,
  destination   text        not null,
  purpose       text        not null,
  status        text        not null default 'awaiting_confirmation' check (status in
                  ('awaiting_confirmation','confirmed','running','paused','completed','blocked','failed','cancelled')),
  plan          jsonb       not null,          -- no secrets: tokens only
  profile       jsonb       not null default '{}'::jsonb, -- non-sensitive fields typed into the form
  plan_hash     text        not null,
  confirmed_hash text,
  confirmed_at  timestamptz,
  next_step     int         not null default 0,
  result        jsonb,                         -- redacted log + pause info
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists royalty_runs_user on public.royalty_runs (user_id, created_at desc);
alter table public.royalty_runs enable row level security;
revoke all on public.royalty_runs from public, anon;
grant select, insert, update on public.royalty_runs to service_role;
grant select on public.royalty_runs to authenticated;
drop policy if exists royalty_runs_owner_read on public.royalty_runs;
create policy royalty_runs_owner_read on public.royalty_runs for select to authenticated using (user_id = auth.uid());

create table if not exists public.royalty_audit_log (
  id         bigserial   primary key,
  run_id     uuid        not null,
  user_id    uuid        not null,
  event      text        not null,
  detail     jsonb       not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists royalty_audit_log_run on public.royalty_audit_log (run_id, id);
alter table public.royalty_audit_log enable row level security;
revoke all on public.royalty_audit_log from public, anon;
grant select, insert on public.royalty_audit_log to service_role;
grant usage on sequence public.royalty_audit_log_id_seq to service_role;
grant select on public.royalty_audit_log to authenticated;
drop policy if exists royalty_audit_owner_read on public.royalty_audit_log;
create policy royalty_audit_owner_read on public.royalty_audit_log for select to authenticated using (user_id = auth.uid());

-- Append-only: no updates or deletes, even for service_role.
create or replace function public.royalty_audit_immutable() returns trigger language plpgsql as $$
begin raise exception 'royalty_audit_log is append-only'; end $$;
drop trigger if exists royalty_audit_no_update on public.royalty_audit_log;
create trigger royalty_audit_no_update before update or delete on public.royalty_audit_log
  for each row execute function public.royalty_audit_immutable();
