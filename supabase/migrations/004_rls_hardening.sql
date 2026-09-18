-- 004_rls_hardening.sql — Replace 001's permissive placeholder RLS policies
-- with real user-scoped policies.
--
-- Background: migration 001 enabled RLS on seven tables but shipped
-- `for all using (true)` placeholder policies (applied to PUBLIC) on six of
-- them — catalog_tracks, course_progress, directory_listings, directory_lists,
-- service_runs, visitors — because Supabase Auth was not wired yet. Supabase
-- Auth IS wired now (magic-link login; see lib/supabase/server.ts), so the
-- placeholders are replaced here with the policies 001's own TODO comments
-- prescribed.
--
-- Access model after this migration (Patrick's gating model):
--   catalog_tracks   — owner only:          auth.uid()::text = user_id
--   course_progress  — owner only:          auth.uid()::text = user_id
--   directory_lists  — owner only:          auth.uid()::text = user_id
--   service_runs     — owner only:          auth.uid()::text = user_id
--                      (rows with NULL user_id — e.g. anonymous/system runs —
--                       stay server-side only; auth.uid() is never NULL-equal)
--   directory_listings — signed-in SELECT only (contacts included); anon uses
--                      the directory_listings_public view. Writes stay
--                      server-side.
--   visitors         — NO direct policy and NO grants: server-side only.
--                      visitors has no user_id to scope by (it is keyed by the
--                      anonymous visitor_id cookie), and all tracking reads/
--                      writes happen server-side through the service-role
--                      client, so locking it down loses nothing.
--   courses          — public SELECT (anon-readable marketing surface).
--
-- Why this does not break the app: every API route and server component
-- reads/writes tables through the service-role client
-- (lib/supabase/server.ts createServiceClient), which BYPASSES RLS. The anon
-- SSR client (createServerAuthClient) is used only for auth.getUser() / the
-- auth callback and never issues table queries, and there is no browser-side
-- Supabase client at all. Tightening RLS therefore cannot break existing
-- reads/writes; it only narrows what a leaked/misused anon or authenticated
-- key could do directly.
--
-- user_id columns here are TEXT (see 001), while auth.uid() returns UUID —
-- hence the ::text cast, exactly as 001's TODO example prescribed. (003's
-- academy tables use UUID user_id columns, so they use auth.uid() = user_id
-- directly.) Policies are scoped `to authenticated` rather than PUBLIC: anon
-- would fail auth.uid() anyway, but explicit scoping keeps anon fully out.
--
-- Grant audit (this migration):
--   - Authenticated users get DML on the four owner-scoped tables and SELECT
--     on directory_listings — each constrained by the RLS policies above.
--   - anon keeps SELECT on directory_listings_public (view, by design runs as
--     its owner so the table's RLS does not apply) and on courses (001's
--     documented "marketing surface" intent; see below).
--   - anon is explicitly locked out of every table (001 already revoked anon
--     on directory_listings; this extends the belt-and-suspenders revoke to
--     the rest).
--   - courses: 001 granted SELECT on courses to anon/authenticated and
--     commented "Anon-readable: marketing surface", but never created a
--     policy — with RLS enabled and no policy, those grants were dead (zero
--     rows). The "public read courses" policy below activates the documented
--     intent instead of leaving a misleading grant.
--   - profiles (002): untouched — RLS on, no policies, no grants: service_role
--     only, as designed.
--
-- Run in the Supabase SQL editor (service role) or via psql with a direct
-- connection. Idempotent: every DROP uses IF EXISTS.

-- ============================================================================
-- 1. Drop the permissive placeholders from 001
-- ============================================================================
drop policy if exists "v1 placeholder: allow all" on catalog_tracks;
drop policy if exists "v1 placeholder: allow all" on course_progress;
drop policy if exists "v1 placeholder: allow all" on directory_listings;
drop policy if exists "v1 placeholder: allow all" on directory_lists;
drop policy if exists "v1 placeholder: allow all" on service_runs;
drop policy if exists "v1 placeholder: allow all" on visitors;

-- ============================================================================
-- 2. Owner-scoped policies: users manage only their own rows
--    (re-runnable: drop the new policies first)
-- ============================================================================
drop policy if exists "own catalog tracks" on catalog_tracks;
create policy "own catalog tracks"
  on catalog_tracks for all to authenticated
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

drop policy if exists "own course progress" on course_progress;
create policy "own course progress"
  on course_progress for all to authenticated
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

drop policy if exists "own directory lists" on directory_lists;
create policy "own directory lists"
  on directory_lists for all to authenticated
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

drop policy if exists "own service runs" on service_runs;
create policy "own service runs"
  on service_runs for all to authenticated
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

-- ============================================================================
-- 3. Directory listings: signed-in SELECT only (contacts visible to members)
--    Writes stay server-side (service_role). Anon uses the public view.
-- ============================================================================
drop policy if exists "signed-in read listings" on directory_listings;
create policy "signed-in read listings"
  on directory_listings for select to authenticated
  using (true);

-- ============================================================================
-- 4. visitors: server-side only — no policy, no grants
--    (placeholder dropped in section 1; nothing replaces it)
-- ============================================================================

-- ============================================================================
-- 5. courses: activate 001's documented anon-readable intent
-- ============================================================================
drop policy if exists "public read courses" on courses;
create policy "public read courses"
  on courses for select to anon, authenticated
  using (true);

-- ============================================================================
-- 6. Grant audit: anon/authenticated get no direct table grants beyond
--    what the policies above require. Service role is unaffected by grants
--    and bypasses RLS regardless.
-- ============================================================================
-- Owner-scoped tables: authenticated gets DML, RLS constrains to own rows.
grant select, insert, update, delete on catalog_tracks  to authenticated;
grant select, insert, update, delete on course_progress to authenticated;
grant select, insert, update, delete on directory_lists to authenticated;
grant select, insert, update, delete on service_runs   to authenticated;

-- Signed-in users may read the full listings table (contacts included);
-- no writes, and anon stays locked out (001's revoke, repeated here).
grant select on directory_listings to authenticated;
revoke all on directory_listings from anon;

-- visitors: nobody but the owner/service role.
revoke all on visitors from anon, authenticated;

-- anon locked out of the owner-scoped tables entirely (belt + suspenders;
-- the policies above are `to authenticated` anyway).
revoke all on catalog_tracks  from anon;
revoke all on course_progress from anon;
revoke all on directory_lists from anon;
revoke all on service_runs    from anon;

-- courses: keep 001's grant (now effective via the public-read policy).
grant select on courses to anon, authenticated;
