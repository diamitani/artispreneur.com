-- 047: per-user MCP servers for the "Add your tools" page.
--
-- Each artist can add remote MCP servers (Streamable HTTP). Rows are
-- strictly per user: there is no shared server and no cross-user read.
-- The optional bearer token is sealed in the app (AES-256-GCM,
-- SENSITIVE_DATA_KEY, AAD bound to user + server id) before it is stored,
-- and the table has no client policies: only the service role reads it,
-- so the browser never receives the envelope.

create table if not exists public.user_mcp_servers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  url text not null check (url ~ '^https://' and char_length(url) <= 300),
  auth_envelope text,
  status text not null default 'pending' check (status in ('pending', 'connected', 'error')),
  server_name text,
  tool_count integer not null default 0,
  read_only_tool_count integer not null default 0,
  last_error text,
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, url)
);

create index if not exists user_mcp_servers_user_idx on public.user_mcp_servers (user_id);

alter table public.user_mcp_servers enable row level security;
-- Deliberately no policies: anon/authenticated get nothing; the API routes
-- use the service role and always filter by the signed-in user's id.
revoke all on public.user_mcp_servers from anon, authenticated;
