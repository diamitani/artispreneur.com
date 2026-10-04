-- Minimal stand-ins for Supabase objects the Rostr migrations depend on.
-- Used only by tests/harness/ledger-sql.test.sh against a throwaway Postgres.
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role; end if;
end $$;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
create table if not exists public.profiles (user_id text primary key, tier text not null default 'free');
create table if not exists public.token_budgets (
  user_id uuid not null references auth.users(id) on delete cascade,
  budget_date date not null, tokens_used bigint not null default 0 check (tokens_used >= 0),
  updated_at timestamptz not null default now(), primary key (user_id, budget_date));
create table if not exists public.products (slug text primary key);
create table if not exists public.service_previews (
  user_id text not null, product_slug text not null references public.products(slug),
  used_count int not null default 0 check (used_count >= 0),
  updated_at timestamptz not null default now(), primary key (user_id, product_slug));
