-- 012_waitlist_leads.sql — Soft marketplace + human services stubs (WL-6 / WL-7)
--
-- Captures "Request a skill" and human-help waitlist submissions.
-- Applies when Supabase is available; the API still accepts leads and returns
-- 202 when this table is missing (mailto / log fallback).
-- Idempotent.

create table if not exists public.waitlist_leads (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('skill_request', 'human_service')),
  email text,
  name text,
  payload jsonb not null default '{}'::jsonb,
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists waitlist_leads_kind_created_idx
  on public.waitlist_leads (kind, created_at desc);

alter table public.waitlist_leads enable row level security;

-- Service role inserts from the API; no public read/write policies.
comment on table public.waitlist_leads is
  'WL-6/WL-7 soft launch leads: skill requests and human-service waitlist. Written by service role only.';
