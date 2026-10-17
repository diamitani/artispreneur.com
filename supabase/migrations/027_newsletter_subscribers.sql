-- 027: newsletter_subscribers — public email capture for the Artispreneur
-- newsletter. Idempotent: the table already exists on production from the
-- original signup form (which was later removed); this migration fills in the
-- columns the rebuilt flow needs and closes the open browser-write policy.
-- Access model matches 026: RLS on, NO policies, no browser access. Only
-- authenticated server routes (service role) read and write.
--
-- Run once in the Supabase SQL editor.

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) between 3 and 320),
  status text not null default 'subscribed' check (status in ('subscribed', 'unsubscribed')),
  source text not null default 'site' check (char_length(source) <= 80),
  -- 64 hex chars, used in the one-click unsubscribe link. No extension needed.
  unsubscribe_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  subscribed_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Columns the pre-existing production table is missing.
alter table public.newsletter_subscribers
  add column if not exists status text not null default 'subscribed';
alter table public.newsletter_subscribers
  add column if not exists unsubscribe_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
alter table public.newsletter_subscribers
  add column if not exists created_at timestamptz not null default now();
alter table public.newsletter_subscribers
  add column if not exists updated_at timestamptz not null default now();
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'newsletter_subscribers_status_check'
  ) then
    alter table public.newsletter_subscribers
      add constraint newsletter_subscribers_status_check check (status in ('subscribed', 'unsubscribed'));
  end if;
end $$;

-- Close browser-side writes: the old "Anyone can subscribe" INSERT policy let
-- anonymous clients write straight to the table, bypassing API validation and
-- rate limiting. Nothing on the site uses it anymore (the old form is gone).
drop policy if exists "Anyone can subscribe" on public.newsletter_subscribers;
-- Redundant: the service role bypasses RLS regardless.
drop policy if exists "Service role read" on public.newsletter_subscribers;

alter table public.newsletter_subscribers enable row level security;
revoke all on public.newsletter_subscribers from anon, authenticated;

comment on table public.newsletter_subscribers is
  'Newsletter email capture. Server-only (service role); subscribe/unsubscribe go through /api/newsletter routes.';
