-- 073_roster_invites.sql
-- Roster workspace: invites, artist consent and seat limits.
-- UNAPPLIED (Patrick applies by hand). Additive and idempotent.
-- Needs 036_label_roster.sql (label_workspaces, roster_members).
--
-- The rule this file enforces: a manager sees an artist's records only after
-- that artist, signed in to their own account, accepts an invite sent to their
-- email and picks what to share. The artist can change or end it at any time.
-- Seat limits are checked here, under a row lock, so two people accepting at
-- the same moment can never take the same last seat.
--
-- Same posture as 036: RLS on, no grants to anon/authenticated, service role
-- only. The app checks who is signed in before it calls these functions.

-- One roster per account.
create unique index if not exists label_workspaces_one_per_owner
  on public.label_workspaces (owner_user_id);

alter table public.roster_members
  add column if not exists display_name text,
  add column if not exists scopes text[] not null default '{}',
  add column if not exists consented_at timestamptz,
  add column if not exists removed_at timestamptz,
  add column if not exists removed_by text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'roster_members_scopes_check'
                 and conrelid = 'public.roster_members'::regclass) then
    alter table public.roster_members add constraint roster_members_scopes_check
      check (scopes <@ array['catalog','royalties','contracts']::text[]);
  end if;
end $$;

create table if not exists public.roster_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.label_workspaces(id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) between 3 and 254),
  artist_label text not null check (char_length(artist_label) between 1 and 120),
  -- SHA-256 of the link's token. The link itself is never stored.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  expires_at timestamptz not null,
  accepted_by text,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists roster_invites_one_pending
  on public.roster_invites (workspace_id, email) where status = 'pending';

alter table public.roster_invites enable row level security;
revoke all on public.roster_invites from public, anon, authenticated;
grant all on public.roster_invites to service_role;

-- Create (or replace) the invite for one email. Pending invites hold a seat.
-- Returns: created | no_workspace | no_seats
create or replace function public.roster_create_invite(
  p_owner text, p_email text, p_label text, p_token_hash text, p_seat_limit int, p_expires timestamptz
) returns table (result text, invite_id uuid)
language plpgsql set search_path = '' as $$
declare v_ws uuid; v_used int; v_id uuid;
begin
  select w.id into v_ws from public.label_workspaces w where w.owner_user_id = p_owner for update;
  if v_ws is null then return query select 'no_workspace'::text, null::uuid; return; end if;

  select (select count(*) from public.roster_members m where m.workspace_id = v_ws and m.status = 'active')
       + (select count(*) from public.roster_invites i where i.workspace_id = v_ws and i.status = 'pending'
            and i.expires_at > now() and i.email <> lower(p_email))
    into v_used;
  if v_used >= p_seat_limit then return query select 'no_seats'::text, null::uuid; return; end if;

  update public.roster_invites i set status = 'revoked'
    where i.workspace_id = v_ws and i.email = lower(p_email) and i.status = 'pending';
  insert into public.roster_invites (workspace_id, email, artist_label, token_hash, expires_at)
    values (v_ws, lower(p_email), p_label, p_token_hash, p_expires) returning id into v_id;
  return query select 'created'::text, v_id;
end $$;

-- The artist accepts. Their signed-in email must be the invited one.
-- Returns: accepted | not_found | expired | wrong_email | own_roster | no_scopes | no_seats
create or replace function public.roster_accept_invite(
  p_token_hash text, p_user text, p_email text, p_scopes text[], p_seat_limit int
) returns text
language plpgsql set search_path = '' as $$
declare v_inv public.roster_invites%rowtype; v_owner text; v_used int;
begin
  select * into v_inv from public.roster_invites i where i.token_hash = p_token_hash;
  if not found then return 'not_found'; end if;
  -- Lock the roster first (same order as roster_create_invite), then re-read.
  select w.owner_user_id into v_owner from public.label_workspaces w where w.id = v_inv.workspace_id for update;
  select * into v_inv from public.roster_invites i where i.token_hash = p_token_hash for update;
  if v_owner is null or not found or v_inv.status <> 'pending' then return 'not_found'; end if;
  if v_inv.expires_at <= now() then return 'expired'; end if;
  if v_inv.email <> lower(coalesce(p_email, '')) then return 'wrong_email'; end if;
  if v_owner = p_user then return 'own_roster'; end if;
  if coalesce(cardinality(p_scopes), 0) = 0 then return 'no_scopes'; end if;

  select count(*) into v_used from public.roster_members m
    where m.workspace_id = v_inv.workspace_id and m.status = 'active' and m.artist_user_id <> p_user;
  if v_used >= p_seat_limit then return 'no_seats'; end if;

  insert into public.roster_members as m
      (workspace_id, artist_user_id, role, status, invited_email, display_name, scopes, consented_at)
    values (v_inv.workspace_id, p_user, 'artist', 'active', v_inv.email, v_inv.artist_label, p_scopes, now())
    on conflict (workspace_id, artist_user_id) do update
      set status = 'active', invited_email = excluded.invited_email, display_name = excluded.display_name,
          scopes = excluded.scopes, consented_at = now(), removed_at = null, removed_by = null, updated_at = now();
  update public.roster_invites i set status = 'accepted', accepted_by = p_user, accepted_at = now()
    where i.id = v_inv.id;
  return 'accepted';
end $$;

revoke all on function public.roster_create_invite(text, text, text, text, int, timestamptz) from public, anon, authenticated;
revoke all on function public.roster_accept_invite(text, text, text, text[], int) from public, anon, authenticated;
grant execute on function public.roster_create_invite(text, text, text, text, int, timestamptz) to service_role;
grant execute on function public.roster_accept_invite(text, text, text, text[], int) to service_role;

comment on table public.roster_invites is 'Roster invites. Token stored as a hash; service role only.';
comment on column public.roster_members.scopes is 'What the artist agreed to share: catalog, royalties, contracts. Written by roster_accept_invite or the artist.';
