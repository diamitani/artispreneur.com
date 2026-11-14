-- 043: Chat attachments (Agent Standard v1 §3.1).
--
-- Files the artist attaches in Ask Artie / desk chats: images, PDFs, DOCX,
-- CSV and text. The browser uploads straight to the private `chat-uploads`
-- bucket through a signed upload URL (Vercel caps request bodies at ~4.5 MB);
-- the server then sniffs the bytes, extracts text (PDF text layer, DOCX,
-- CSV/TXT) and marks the row ready. The chat route only ever loads rows by
-- id AND user_id, and passes images / scanned PDFs to the model as bytes.
--
-- Access model matches 024_artist_vault_contracts: RLS on, NO policies,
-- grants revoked from anon and authenticated. Only authenticated server
-- routes (service role) read and write, scoped to the signed-in user in code.
--
-- Purely additive and idempotent. Run once in the Supabase SQL editor.
-- Retention (Agent Standard: 90 days unless saved to the Vault) is a
-- follow-up cron; nothing deletes rows automatically yet.

create table if not exists public.chat_attachments (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  conversation_id uuid,
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 200),
  kind text not null check (kind in ('image', 'pdf', 'docx', 'csv', 'text')),
  media_type text not null check (char_length(media_type) <= 120),
  bytes bigint not null default 0 check (bytes >= 0),
  sha256 text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  pages integer check (pages is null or pages >= 0),
  status text not null default 'pending' check (status in ('pending', 'ready', 'rejected')),
  ocr_status text not null default 'none' check (ocr_status in ('text', 'needs_vision', 'none')),
  extracted_text text check (extracted_text is null or char_length(extracted_text) <= 100000),
  error text check (error is null or char_length(error) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists chat_attachments_user_idx
  on public.chat_attachments (user_id, created_at desc);

alter table public.chat_attachments enable row level security;
revoke all on public.chat_attachments from anon, authenticated;

comment on table public.chat_attachments is
  'Files attached in chat. Server-only (service role); every query is scoped by user_id in the API route.';

-- Private bucket. 100 MB is the Pro/Label cap; Free (10 MB) and All-Access
-- (25 MB) are enforced in lib/chat/attachments.ts before a URL is signed and
-- re-checked on the stored object. The project-wide Storage upload limit in
-- Supabase (Settings → Storage) must be at least 100 MB for Pro uploads.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-uploads',
  'chat-uploads',
  false,
  104857600,
  array[
    'image/png', 'image/jpeg', 'image/webp', 'image/gif',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/csv', 'text/plain', 'text/markdown'
  ]
)
on conflict (id) do nothing;
