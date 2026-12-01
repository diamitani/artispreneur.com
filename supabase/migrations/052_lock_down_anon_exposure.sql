-- 052_lock_down_anon_exposure.sql — close anonymous write/exec exposure found by
-- the Supabase security advisor on the production project (2026-11-30).
-- UNAPPLIED. Production applies this by hand (Patrick). Do NOT apply from app
-- code, CI or an agent. Every statement is idempotent (REVOKE / ENABLE RLS).
--
-- What was found (read-only checks against nzkhlyqikntykqnlerkj):
--
--  1. public.directory_listings_public is an auto-updatable view that runs with
--     its owner's rights (security definer; reloptions empty), and role `anon`
--     holds INSERT, UPDATE, DELETE, TRUNCATE on it. Anyone with the public anon
--     key (it ships in the site's JavaScript) can very likely edit or delete rows
--     of directory_listings (53,612 rows) through it, because the view owner
--     bypasses RLS. Migration 004 intended SELECT only; production drifted.
--     (Not tested with a write: that would modify production data.)
--  2. public.directory_contacts (a legacy view over artistepks_directory_contacts,
--     has a contact_email column) and six more legacy views have the same
--     anon write grants. directory_contacts holds 34 rows, none with an email
--     today, so nothing leaks yet.
--  3. public.seed_import_progress and public.artistepks_stripe_events have RLS
--     OFF, so anon can read and write them. The repo's only use of
--     seed_import_progress is ops/starter-pack-import (management token, which
--     bypasses RLS); artistepks_stripe_events is not used by this repo.
--  4. public.bulk_import_artists(jsonb) and public.handle_new_user() are
--     SECURITY DEFINER and executable by anon/authenticated through
--     /rest/v1/rpc. Neither is called by this repo (handle_new_user runs as an
--     auth.users trigger, which does not need the caller to hold EXECUTE).
--
-- What this does NOT change (on purpose):
--  - SELECT on directory_listings_public stays for anon and authenticated: the
--    site's public directory and apps/data-api read it, and it has no contact
--    columns.
--  - The view stays security definer: that is what lets anon read it while the
--    base table (contacts included) stays locked. Switching it to
--    security_invoker would break public reads. The advisor's "Security Definer
--    View" ERROR on this view is expected; revoking writes is the real fix.
--  - increment_epk_views / increment_epk_downloads stay anon-callable (public EPK
--    pages count views). Reviewing them is a separate decision.
--  - SELECT on directory_contacts stays for now. Decide separately whether the
--    legacy artistepks app still needs it; if not, revoke it too.
--
-- Verify after applying (each should return no rows):
--   select grantee, table_name, privilege_type from information_schema.role_table_grants
--     where table_schema='public' and grantee in ('anon','authenticated')
--       and table_name='directory_listings_public' and privilege_type <> 'SELECT';
--   select relname from pg_class where relnamespace='public'::regnamespace
--     and relkind='r' and not relrowsecurity;
--   select p.proname, r.rolname from pg_proc p, pg_roles r
--     where p.pronamespace='public'::regnamespace
--       and p.proname in ('bulk_import_artists','handle_new_user')
--       and r.rolname in ('anon','authenticated')
--       and has_function_privilege(r.oid, p.oid, 'EXECUTE');

-- 1. This repo's public directory surface: read-only for everyone.
revoke insert, update, delete, truncate, references, trigger
  on public.directory_listings_public from anon, authenticated;

-- 2. Legacy artistepks views: anon must never write through a definer view.
--    (authenticated is left alone: the legacy app may write as a signed-in user.)
do $$
declare
  v text;
begin
  foreach v in array array[
    'directory_contacts', 'artist_stats', 'campaigns', 'campaign_targets',
    'messages', 'knowledge_files', 'subscriptions'
  ] loop
    if to_regclass('public.' || v) is not null then
      execute format(
        'revoke insert, update, delete, truncate, references, trigger on public.%I from anon', v);
    end if;
  end loop;
end $$;

-- 3. Tables with RLS off: turn it on (no policies = no access for anon and
--    authenticated; the service role and the management token bypass RLS).
do $$
declare
  t text;
begin
  foreach t in array array['seed_import_progress', 'artistepks_stripe_events'] loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I enable row level security', t);
      execute format('revoke all on public.%I from anon, authenticated', t);
    end if;
  end loop;
end $$;

-- 4. Definer functions nobody outside the server should call.
do $$
begin
  if to_regprocedure('public.bulk_import_artists(jsonb)') is not null then
    revoke execute on function public.bulk_import_artists(jsonb) from public, anon, authenticated;
  end if;
  if to_regprocedure('public.handle_new_user()') is not null then
    revoke execute on function public.handle_new_user() from public, anon, authenticated;
  end if;
end $$;
