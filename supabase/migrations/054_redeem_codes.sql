-- Redeem codes: a real, in-app free All-Access trial. Redeemed at
-- /app/settings (or /api/redeem). Free users only; paid tiers are never touched.
-- Expiry is enforced in the database by an hourly job (pg_cron) so every
-- reader of profiles.tier sees the downgrade.
alter table profiles add column if not exists trial_ends_at timestamptz;

create table if not exists redeem_codes (
  code text primary key,
  grant_tier text not null default 'all_access',
  days int not null default 30,
  max_uses int not null default 1000,
  uses int not null default 0,
  active boolean not null default true,
  expires_at timestamptz,
  note text,
  created_at timestamptz not null default now()
);
create table if not exists code_redemptions (
  code text not null references redeem_codes(code),
  user_id text not null,
  redeemed_at timestamptz not null default now(),
  primary key (code, user_id)
);
alter table redeem_codes enable row level security;
alter table code_redemptions enable row level security;

create or replace function redeem_code(p_code text, p_user_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c redeem_codes%rowtype; cur text; ends timestamptz;
begin
  select * into c from redeem_codes where code = upper(trim(p_code)) for update;
  if not found or not c.active or (c.expires_at is not null and c.expires_at < now()) or c.uses >= c.max_uses then
    return jsonb_build_object('ok', false, 'error', 'That code is not valid or has expired.');
  end if;
  if exists (select 1 from code_redemptions where code = c.code and user_id = p_user_id) then
    return jsonb_build_object('ok', false, 'error', 'You already used this code.');
  end if;
  select tier into cur from profiles where user_id = p_user_id limit 1;
  if cur is null then
    return jsonb_build_object('ok', false, 'error', 'Finish setting up your account first.');
  end if;
  if cur <> 'free' then
    return jsonb_build_object('ok', false, 'error', 'Your account already has a paid plan, so this code is not needed.');
  end if;
  ends := now() + make_interval(days => c.days);
  update profiles set tier = c.grant_tier, subscription_status = 'code_trial', trial_ends_at = ends, updated_at = now()
    where user_id = p_user_id;
  insert into code_redemptions(code, user_id) values (c.code, p_user_id);
  update redeem_codes set uses = uses + 1 where code = c.code;
  return jsonb_build_object('ok', true, 'tier', c.grant_tier, 'days', c.days, 'ends_at', ends);
end $$;
revoke all on function redeem_code(text, text) from public, anon, authenticated;
grant execute on function redeem_code(text, text) to service_role;

create or replace function expire_code_trials() returns int
language sql security definer set search_path = public as $$
  with u as (
    update profiles set tier = 'free', subscription_status = null, trial_ends_at = null, updated_at = now()
    where subscription_status = 'code_trial' and trial_ends_at < now() returning 1)
  select count(*)::int from u $$;
revoke all on function expire_code_trials() from public, anon, authenticated;
grant execute on function expire_code_trials() to service_role;

insert into redeem_codes(code, days, max_uses, note)
values ('FIRSTEPK', 30, 1000, 'Pat EPK outreach, Dec 8 2026: free All-Access for 30 days')
on conflict do nothing;

-- Read-only stats for reports: select * from redeem_code_stats;
create or replace view redeem_code_stats as
select c.code, c.uses, c.max_uses, c.active,
  (select count(*) from code_redemptions r where r.code = c.code and r.redeemed_at > now() - interval '24 hours') as last_24h,
  (select count(*) from code_redemptions r join profiles p on p.user_id = r.user_id
     where r.code = c.code and p.subscription_status = 'code_trial') as active_trials
from redeem_codes c;
revoke all on redeem_code_stats from public, anon, authenticated;
