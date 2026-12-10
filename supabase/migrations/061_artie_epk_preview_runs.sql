-- Private, atomic review artifact pair; apply to the separately verified preview project only for testing.
create table if not exists public.artie_epk_preview_runs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  html text not null check (octet_length(html) <= 1250000),
  pdf_base64 text not null check (octet_length(pdf_base64) <= 2000000),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
alter table public.artie_epk_preview_runs enable row level security;
revoke all on public.artie_epk_preview_runs from public, anon, authenticated;
grant select, insert on public.artie_epk_preview_runs to service_role;
