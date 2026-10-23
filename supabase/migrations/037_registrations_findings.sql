-- 037_registrations_findings.sql
-- WS9-B: per work/recording registration status and cited audit findings.
-- UNAPPLIED (Patrick applies by hand). Additive, idempotent.
-- Service-role posture mirroring 030/032.
-- Citation rule enforced in code (lib/spine): a finding without a citation
-- cannot be marked artist_visible. The check below is a second guard.

create table if not exists public.spine_registrations (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  track_id uuid references public.catalog_tracks(id) on delete set null,
  work_key text not null,
  registry text not null check (registry in ('ascap','bmi_songview','mlc','soundexchange','afm_sag_aftra','ppl','prs')),
  status text not null default 'unknown' check (status in ('registered','missing','wrong','unknown')),
  external_ref text,
  source text not null default 'operator' check (source in ('operator','mlc_api','self_report')),
  lookup_date date,
  citation jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, work_key, registry)
);
create index if not exists spine_registrations_user_idx on public.spine_registrations (user_id, registry);

create table if not exists public.spine_findings (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  audit_run_id uuid,
  track_id uuid references public.catalog_tracks(id) on delete set null,
  work_key text not null,
  registry text,
  rule_id text not null,
  severity text not null default 'medium' check (severity in ('low','medium','high')),
  title text not null check (length(title) between 1 and 300),
  detail text not null default '',
  citation jsonb,
  deadline date,
  estimated_low_usd numeric(12,2),
  estimated_high_usd numeric(12,2),
  estimate_basis text,
  artist_visible boolean not null default false,
  created_at timestamptz not null default now(),
  constraint spine_findings_visible_needs_citation check (artist_visible = false or citation is not null)
);
create index if not exists spine_findings_user_idx on public.spine_findings (user_id, created_at desc);

create table if not exists public.spine_audit_runs (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  source text not null default 'operator' check (source in ('operator','mlc_api','self_report','mixed')),
  findings_count integer not null default 0,
  writer_run_id text,
  created_at timestamptz not null default now()
);
create index if not exists spine_audit_runs_user_idx on public.spine_audit_runs (user_id, created_at desc);

alter table public.spine_registrations enable row level security;
alter table public.spine_findings enable row level security;
alter table public.spine_audit_runs enable row level security;
revoke all on public.spine_registrations, public.spine_findings, public.spine_audit_runs from public, anon, authenticated;
grant all on public.spine_registrations, public.spine_findings, public.spine_audit_runs to service_role;

comment on table public.spine_findings is 'WS9 cited audit findings. artist_visible requires a citation (DB check plus lib/spine enforcement). Service role only.';
