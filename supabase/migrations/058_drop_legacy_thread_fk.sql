-- 058_drop_legacy_thread_fk.sql
-- agent_threads.user_id pointed at legacy_profiles_202601 (a renamed legacy
-- table), which blocked thread creation for any user not in it — including
-- every new signup. Drop the stale FK (data untouched; the auth.users link
-- is enforced at the API layer). Matches live DB, applied 2026-12-09.

alter table public.agent_threads drop constraint agent_threads_user_id_fkey;
