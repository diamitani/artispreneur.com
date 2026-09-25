-- WL-5: optional pgvector store for Artispreneur Manager RAG (prod).
-- Weekend launch uses content/rag/corpus.json + keyword retrieval.
-- Apply this migration when OPENAI_API_KEY (or EMBEDDING_API_KEY) is available
-- and RAG_EMBEDDINGS=1 is set. Re-index via scripts/rag/export-corpus.ts + a
-- future upsert job (not required for weekend DoD).

create extension if not exists vector;

create table if not exists public.rag_chunks (
  id text primary key,
  title text not null,
  desk text,
  skill_id text,
  source_kind text not null,
  source_url text not null,
  last_updated date,
  body text not null,
  keywords text[] default '{}',
  embedding vector(1536),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rag_chunks_source_kind_idx on public.rag_chunks (source_kind);
create index if not exists rag_chunks_desk_idx on public.rag_chunks (desk);
create index if not exists rag_chunks_skill_id_idx on public.rag_chunks (skill_id);

-- IVFFlat / HNSW after you have rows; placeholder comment for ops:
-- create index rag_chunks_embedding_idx on public.rag_chunks
--   using hnsw (embedding vector_cosine_ops);

comment on table public.rag_chunks is
  'WL-5 Manager RAG corpus. Weekend: JSON file. Prod: embed + upsert from content/rag/corpus.json.';

alter table public.rag_chunks enable row level security;

-- Service role writes; no public read (Manager retrieves server-side only).
