-- 009_desks.sql — Desks: per-artist workspaces (Main, Business, Press,
-- Release, Booking, Content + custom), each with a Library of outputs,
-- a Canvas layout, saved agent conversations, and quality feedback.
--
-- Access model (same as 004): API routes use the service-role client and
-- filter by user_id in code; RLS below is defense-in-depth so a leaked
-- anon/authenticated key can only ever touch the caller's own rows.
-- user_id is UUID (Supabase Auth uid), so policies compare auth.uid() directly.
--
-- Run once in the Supabase SQL editor. Idempotent.

create extension if not exists "pgcrypto";

-- ============================================================================
-- desks
-- ============================================================================
create table if not exists desks (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null,
  kind        text        not null,                 -- main|business|press|release|booking|content|custom
  base_kind   text        not null,                 -- which agent brief this desk uses (custom desks borrow one)
  name        text        not null,
  tagline     text,
  position    int         not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists desks_user_idx on desks (user_id, position);
-- One of each built-in desk per artist; custom desks are unlimited.
create unique index if not exists desks_user_builtin_uniq
  on desks (user_id, kind) where kind <> 'custom';

-- ============================================================================
-- desk_conversations + desk_messages (saved chats)
-- ============================================================================
create table if not exists desk_conversations (
  id             uuid        primary key default gen_random_uuid(),
  user_id        uuid        not null,
  desk_id        uuid        not null references desks (id) on delete cascade,
  title          text        not null default 'New chat',
  message_count  int         not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists desk_conversations_desk_idx on desk_conversations (desk_id, updated_at desc);

create table if not exists desk_messages (
  id               uuid        primary key default gen_random_uuid(),
  user_id          uuid        not null,
  conversation_id  uuid        not null references desk_conversations (id) on delete cascade,
  role             text        not null check (role in ('user', 'assistant')),
  content          text        not null,
  created_at       timestamptz not null default now()
);
create index if not exists desk_messages_conv_idx on desk_messages (conversation_id, created_at);

-- ============================================================================
-- desk_items — the Library (CMS) + Canvas positions
-- ============================================================================
create table if not exists desk_items (
  id               uuid        primary key default gen_random_uuid(),
  user_id          uuid        not null,
  desk_id          uuid        not null references desks (id) on delete cascade,
  type             text        not null default 'doc',      -- bio|epk|pitch|plan|note|...
  title            text        not null,
  body             text        not null default '',          -- markdown
  status           text        not null default 'draft' check (status in ('draft', 'review', 'final')),
  source           text        not null default 'manual' check (source in ('agent', 'manual', 'rostr')),
  conversation_id  uuid        references desk_conversations (id) on delete set null,
  canvas_x         int,
  canvas_y         int,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists desk_items_desk_idx on desk_items (desk_id, updated_at desc);

-- ============================================================================
-- desk_feedback — artist ratings (the human half of the evaluation loop)
-- ============================================================================
create table if not exists desk_feedback (
  id               uuid        primary key default gen_random_uuid(),
  user_id          uuid        not null,
  desk_id          uuid        references desks (id) on delete set null,
  conversation_id  uuid        references desk_conversations (id) on delete set null,
  item_id          uuid        references desk_items (id) on delete set null,
  rating           smallint    not null check (rating in (-1, 1)),
  note             text,
  excerpt          text,                                     -- first ~500 chars of what was rated
  created_at       timestamptz not null default now()
);
create index if not exists desk_feedback_desk_idx on desk_feedback (desk_id, created_at desc);

-- ============================================================================
-- RLS: owner-only, authenticated only; anon locked out
-- ============================================================================
alter table desks              enable row level security;
alter table desk_conversations enable row level security;
alter table desk_messages      enable row level security;
alter table desk_items         enable row level security;
alter table desk_feedback      enable row level security;

drop policy if exists "own desks" on desks;
create policy "own desks" on desks for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own desk conversations" on desk_conversations;
create policy "own desk conversations" on desk_conversations for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own desk messages" on desk_messages;
create policy "own desk messages" on desk_messages for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own desk items" on desk_items;
create policy "own desk items" on desk_items for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own desk feedback" on desk_feedback;
create policy "own desk feedback" on desk_feedback for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on desks, desk_conversations, desk_messages, desk_items, desk_feedback from anon;
grant select, insert, update, delete
  on desks, desk_conversations, desk_messages, desk_items, desk_feedback to authenticated;

-- Make the new schema visible to the API immediately.
notify pgrst, 'reload schema';
