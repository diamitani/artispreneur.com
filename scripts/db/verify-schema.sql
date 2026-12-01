-- Read-only schema check for production migrations.
-- Run in Supabase SQL Editor and paste the output to see which tables or RPCs
-- have not been applied yet. Missing objects sort first.

WITH checks(migration, object_kind, object_name, exists_now) AS (
  VALUES
    -- 049_stagecraft.sql (Stagecraft venues, blocked dates, bookings, waitlist)
    ('049_stagecraft.sql', 'table', 'public.venues', to_regclass('public.venues') IS NOT NULL),
    ('049_stagecraft.sql', 'table', 'public.venue_blocked_dates', to_regclass('public.venue_blocked_dates') IS NOT NULL),
    ('049_stagecraft.sql', 'table', 'public.venue_bookings', to_regclass('public.venue_bookings') IS NOT NULL),
    ('049_stagecraft.sql', 'table', 'public.stagecraft_waitlist', to_regclass('public.stagecraft_waitlist') IS NOT NULL),

    -- 019_rate_limit_buckets.sql
    ('019_rate_limit_buckets.sql', 'table', 'public.rate_limit_buckets', to_regclass('public.rate_limit_buckets') IS NOT NULL),
    ('019_rate_limit_buckets.sql', 'function', 'public.consume_rate_limit_bucket', EXISTS (
      SELECT 1
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = 'consume_rate_limit_bucket'
    )),

    -- 044 (two files share 044_*)
    ('044_agent_files.sql', 'table', 'public.agent_files', to_regclass('public.agent_files') IS NOT NULL),
    ('044_computer_paid_meter.sql', 'table', 'public.computer_usage_runs', to_regclass('public.computer_usage_runs') IS NOT NULL),

    -- 048_rostr_workspaces_and_skills.sql
    ('048_rostr_workspaces_and_skills.sql', 'table', 'public.rostr_workspaces', to_regclass('public.rostr_workspaces') IS NOT NULL),

    -- 050_agent_projects.sql
    ('050_agent_projects.sql', 'table', 'public.agent_projects', to_regclass('public.agent_projects') IS NOT NULL),

    -- 051_user_smtp_accounts.sql
    ('051_user_smtp_accounts.sql', 'table', 'public.user_smtp_accounts', to_regclass('public.user_smtp_accounts') IS NOT NULL),
    ('051_user_smtp_accounts.sql', 'table', 'public.smtp_send_log', to_regclass('public.smtp_send_log') IS NOT NULL),

    -- 052 (two files share 052_*)
    ('052_storage_addons.sql', 'table', 'public.storage_addons', to_regclass('public.storage_addons') IS NOT NULL),
    ('052_lock_down_anon_exposure.sql', 'privilege_check', 'anon_execute_revoked_consume_rate_limit_bucket', NOT COALESCE(
      has_function_privilege(
        'anon',
        (
          SELECT p.oid
          FROM pg_proc p
          JOIN pg_namespace n ON n.oid = p.pronamespace
          WHERE n.nspname = 'public' AND p.proname = 'consume_rate_limit_bucket'
          LIMIT 1
        ),
        'EXECUTE'
      ),
      false
    ))
)
SELECT
  migration,
  object_kind,
  object_name,
  CASE WHEN exists_now THEN 'OK' ELSE 'MISSING' END AS status
FROM checks
ORDER BY exists_now ASC, migration ASC, object_name ASC;
