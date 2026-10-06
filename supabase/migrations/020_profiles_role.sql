-- 020: admin roles on profiles (game plan 4.2 item 2).
--
-- Replaces the hardcoded OPERATOR_EMAILS allowlist in app/api/admin/*.
-- Adding a second operator is now a data change (set role = 'admin'),
-- not a code change. lib/admin.ts checks this column, keeping the email
-- list only as a bootstrap fallback until this migration is verified
-- in production.

alter table public.profiles
  add column if not exists role text not null default 'user'
  check (role in ('user', 'admin'));

-- Bootstrap: the founder's operator emails become admins.
update public.profiles
set role = 'admin'
where lower(email) in ('patrick@artispreneur.com', 'patrick@diamitani.com')
  and role <> 'admin';
