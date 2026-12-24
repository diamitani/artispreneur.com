-- 066: move five tables back from the "archive" schema to "public".
--
-- Some time before 2026-12-24 a database cleanup moved 22 empty-looking
-- tables into a schema named "archive". Five of them are still used by live
-- database functions that the app calls. Those functions look tables up in
-- "public" (PL/pgSQL resolves names when it runs), so after the move each one
-- fails the first time it is called:
--
--   code_redemptions            redeem_code()           -> /api/redeem (promo codes, e.g. FIRSTEPK)
--   credit_reservations         credits_reserve/settle  -> lib/credits/server.ts (credit wallet)
--   credit_free_pool            credits_reserve/settle  -> lib/credits/server.ts
--   legacy_token_reservations   legacy_reserve/settle_tokens -> lib/budgets.ts (daily token budgets)
--   sensitive_access_log        secure_resolve_secret() -> lib/secure/store.ts (portal runner secrets)
--
-- Moving a table keeps its rows, keys, policies and the views that read it.
-- Idempotent: a table already in public, or never archived, is skipped.
do $$
declare t text;
begin
  foreach t in array array['code_redemptions', 'credit_reservations', 'credit_free_pool',
                           'legacy_token_reservations', 'sensitive_access_log']
  loop
    if to_regclass('archive.' || t) is not null and to_regclass('public.' || t) is null then
      execute format('alter table archive.%I set schema public', t);
      raise notice 'restored public.%', t;
    end if;
  end loop;
end $$;
