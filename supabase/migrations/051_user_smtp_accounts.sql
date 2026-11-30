-- 051: Bring-your-own-SMTP sending + send tracking.
--
-- Context: artists on custom-domain webmail (not Gmail) need to pitch radio
-- and press from their own address and see what went out. Platform email
-- (lib/email/service.ts) is transactional only (Resend, artispreneur.com
-- domain) and is never used for artist outreach.
--
-- user_smtp_accounts holds one SMTP login per row; the password is
-- AES-256-GCM ciphertext only (lib/ai/key-crypto.ts, provider "smtp");
-- plaintext never touches the DB. smtp_send_log is the per-artist send log
-- (the tracking surface: status, error, provider message id, when).
--
-- All tables: RLS enabled, service-role only (same pattern as 025/031/032).
-- Idempotent: safe to re-apply. Production applies this by hand (Patrick).

create table if not exists public.user_smtp_accounts (
  id            uuid        not null default gen_random_uuid(),
  user_id       uuid        not null references auth.users(id) on delete cascade,
  label         text        not null,
  host          text        not null,
  port          int         not null,
  secure        boolean     not null default true,
  username      text        not null,
  password_enc  text        not null,
  from_address  text        not null,
  from_name     text,
  last_verified_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (id),
  unique (user_id, from_address)
);
alter table public.user_smtp_accounts enable row level security;
revoke all on public.user_smtp_accounts from public, anon, authenticated;
grant select, insert, update, delete on public.user_smtp_accounts to service_role;

create table if not exists public.smtp_send_log (
  id               uuid        not null default gen_random_uuid(),
  user_id          uuid        not null references auth.users(id) on delete cascade,
  smtp_account_id  uuid        references public.user_smtp_accounts(id) on delete set null,
  to_address       text        not null,
  subject          text        not null,
  body_text        text,
  body_html        text,
  status           text        not null check (status in ('sent','failed')),
  error            text,
  provider_message_id text,
  meta             jsonb       not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  sent_at          timestamptz,
  primary key (id)
);
create index if not exists smtp_send_log_user_created on public.smtp_send_log (user_id, created_at desc);
alter table public.smtp_send_log enable row level security;
revoke all on public.smtp_send_log from public, anon, authenticated;
grant select, insert, update on public.smtp_send_log to service_role;
