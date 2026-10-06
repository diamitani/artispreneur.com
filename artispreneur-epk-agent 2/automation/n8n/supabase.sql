-- EPK automation state. Run once in the Supabase SQL editor.
create table if not exists epk_submissions (
  id           uuid primary key,
  slug         text not null unique,
  status       text not null default 'planning'
               check (status in ('planning','building','editing','awaiting_input','needs_review','ready_for_review','failed')),
  phase        text not null default 'intake',      -- intake, extract, analyze, write, render, done
  version      integer not null default 0,          -- bumped on every finished build; used as the edit lock
  state        jsonb not null default '{}'::jsonb,  -- the whole kit: facts, analysis, copy, storyline, history
  questions    jsonb,                               -- what we are waiting on when status = awaiting_input
  artifacts    jsonb,                               -- {html, brief, csv, pdf:{general,booking,media,brand}} with URLs
  callback_url text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists epk_submissions_status_idx on epk_submissions (status, updated_at);

-- Only the service role (used by n8n) may touch it. No public policies are created on purpose.
alter table epk_submissions enable row level security;

-- Output files (HTML, PDFs, brief, CSV). Public read so the links in the callback open for the artist and bookers.
insert into storage.buckets (id, name, public) values ('epk', 'epk', true) on conflict (id) do nothing;
