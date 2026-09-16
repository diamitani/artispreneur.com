-- 003_academy.sql — Artispreneur Academy LMS tables
-- Progress tracking, certificates, and gamification.
-- Run in the Supabase SQL editor (service role) or via psql with a direct connection.

-- ---------------------------------------------------------------- progress
create table if not exists public.academy_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_slug text not null,
  section_id text not null check (section_id in ('watch','master','apply')),
  status text not null default 'in_progress' check (status in ('in_progress','completed')),
  quiz_score int check (quiz_score >= 0 and quiz_score <= 100),
  quiz_passed boolean not null default false,
  attempts int not null default 0,
  xp_earned int not null default 0,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, course_slug, section_id)
);
create index if not exists academy_progress_user_course_idx
  on public.academy_progress (user_id, course_slug);

-- ---------------------------------------------------------- certificates
create table if not exists public.academy_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_slug text not null,
  code text not null unique,
  issued_at timestamptz not null default now(),
  unique (user_id, course_slug)
);
create index if not exists academy_certificates_user_idx
  on public.academy_certificates (user_id);
create index if not exists academy_certificates_code_idx
  on public.academy_certificates (code);

-- ---------------------------------------------------------- gamification
create table if not exists public.academy_gamification (
  user_id uuid primary key references auth.users(id) on delete cascade,
  total_xp int not null default 0,
  level int not null default 1,
  current_streak int not null default 0,
  longest_streak int not null default 0,
  last_activity_date date,
  badges text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------- RLS
alter table public.academy_progress enable row level security;
alter table public.academy_certificates enable row level security;
alter table public.academy_gamification enable row level security;

-- Users manage only their own rows. Server-side API routes use the service
-- role client (bypasses RLS). Public certificate verification also goes
-- through a service-role API route, so no public read policy is needed here.
drop policy if exists "own progress" on public.academy_progress;
create policy "own progress" on public.academy_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own certificates" on public.academy_certificates;
create policy "own certificates" on public.academy_certificates
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own gamification" on public.academy_gamification;
create policy "own gamification" on public.academy_gamification
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
