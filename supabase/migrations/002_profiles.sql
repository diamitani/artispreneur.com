-- Artispreneur.com — 002: user profiles + paid entitlement flag
--
-- Backs the directory CSV-export gate (Patrick's access model):
--   anonymous      -> directory_listings_public (no contacts)
--   signed-in      -> directory_listings (contacts visible)
--   paid (is_pro)  -> bulk CSV export, enforced server-side in /api/directory/export
--
-- Stripe customer/price wiring comes later; for now is_pro is the
-- entitlement source of truth. Profiles are created automatically on
-- signup via the handle_new_user trigger.

create table if not exists profiles (
  user_id            text        primary key,  -- auth.users.id
  email              text,
  is_pro             boolean     not null default false,
  stripe_customer_id text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
comment on table profiles is 'Per-user profile + paid entitlement flag. Server-side access only (service_role).';

alter table profiles enable row level security;
-- No grants to anon/authenticated: only service_role touches this table,
-- and entitlement checks run server-side in API routes.

-- Auto-create a profile row the moment a user signs up (magic link / OAuth).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, email)
  values (new.id::text, new.email)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill any users who signed up before the trigger existed.
insert into public.profiles (user_id, email)
select id::text, email from auth.users
on conflict (user_id) do nothing;
