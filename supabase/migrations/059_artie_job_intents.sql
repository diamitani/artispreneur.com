-- Server-owned intent and credit reservation. Both are written in one transaction.
create table if not exists public.artie_job_intents (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  job_id text not null unique check (job_id ~ '^job_[0-9a-f]{32}$'),
  request_hash text not null check (request_hash ~ '^[0-9a-f]{64}$'),
  reservation_id uuid not null references public.credit_reservations(id),
  reserved bigint not null check (reserved > 0),
  enqueue_by timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (user_id, request_id)
);
alter table public.artie_job_intents enable row level security;
revoke all on public.artie_job_intents from public, anon, authenticated;
grant select on public.artie_job_intents to service_role;

create or replace function public.artie_reserve_job_intent(
  p_user_id uuid, p_request_id uuid, p_job_id text, p_request_hash text,
  p_max bigint, p_enqueue_by timestamptz
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare previous public.artie_job_intents; budget jsonb;
begin
  if p_user_id is null or p_request_id is null or p_job_id is null or p_request_hash is null
     or p_max is null or p_max < 1 or p_max > 40 or p_enqueue_by is null then
    raise exception 'invalid job intent';
  end if;
  -- Serialize repeats for this artist and intent, including simultaneous requests.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text || ':' || p_request_id::text, 0));
  select * into previous from public.artie_job_intents where user_id = p_user_id and request_id = p_request_id;
  if found then
    if previous.request_hash <> p_request_hash or previous.job_id <> p_job_id then
      return jsonb_build_object('allowed', false, 'reason', 'conflict');
    end if;
    return jsonb_build_object('allowed', true, 'repeat', true, 'job_id', previous.job_id);
  end if;
  if p_enqueue_by < now() or p_enqueue_by > now() + interval '2 minutes' then
    raise exception 'invalid enqueue deadline';
  end if;
  -- A fixed disclosed maximum; do not take the shared free pool.
  budget := public.credits_reserve(p_user_id, p_max, p_max, 0);
  if not coalesce((budget->>'allowed')::boolean, false) then return budget; end if;
  insert into public.artie_job_intents(user_id, request_id, job_id, request_hash, reservation_id, reserved, enqueue_by)
  values (p_user_id, p_request_id, p_job_id, p_request_hash, (budget->>'reservation_id')::uuid, (budget->>'reserved')::bigint, p_enqueue_by);
  return budget || jsonb_build_object('repeat', false, 'job_id', p_job_id);
end; $$;
revoke all on function public.artie_reserve_job_intent(uuid,uuid,text,text,bigint,timestamptz) from public, anon, authenticated;
-- Existing credit functions require service-role writes; grant INSERT only for this RPC.
grant insert on public.artie_job_intents to service_role;
grant execute on function public.artie_reserve_job_intent(uuid,uuid,text,text,bigint,timestamptz) to service_role;

-- Grant access to outstanding holds only to the existing service-role boundary.
create or replace function public.artie_open_job_intents(p_limit integer default 10)
returns table(user_id uuid, job_id text, reservation_id uuid, reserved bigint, enqueue_by timestamptz)
language sql stable security invoker set search_path = '' as $$
  select i.user_id, i.job_id, i.reservation_id, i.reserved, i.enqueue_by
  from public.artie_job_intents i join public.credit_reservations r on r.id = i.reservation_id and r.user_id = i.user_id
  where r.settled_at is null and i.enqueue_by < now() - interval '5 minutes'
  -- Rotate through pending rows rather than blocking newer holds behind a stuck one.
  order by md5(i.job_id || date_trunc('hour', now())::text)
  limit least(50, greatest(1, p_limit));
$$;
revoke all on function public.artie_open_job_intents(integer) from public, anon, authenticated;
grant execute on function public.artie_open_job_intents(integer) to service_role;
