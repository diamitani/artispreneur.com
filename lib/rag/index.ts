/**
 * Artispreneur Manager RAG (WL-5).
 *
 * Weekend: keyword retrieval over content/rag/corpus.json (always works).
 * Prod path: set RAG_EMBEDDINGS=1 + OPENAI_API_KEY, optionally apply
 * supabase/migrations/011_rag_chunks.sql for pgvector persistence.
 */
export type { RagChunk, RagHit, RagRetrieveOptions, RagSourceKind } from "./types";
export { loadRagCorpus, clearRagCorpusCache, getRagCorpusMeta } from "./corpus";
export { retrieve, retrieveKeyword, tokenize } from "./retrieve";
export { formatRagContext, ragCitationSummary } from "./context";
