/** Server-only by convention — import from API routes / scripts, not client components. */
/**
 * Optional embedding path for prod.
 *
 * Weekend default = keyword retrieval (lib/rag/retrieve.ts).
 * Enable with RAG_EMBEDDINGS=1 + OPENAI_API_KEY (or EMBEDDING_API_KEY).
 * Model default: text-embedding-3-small.
 *
 * Supabase pgvector: see supabase/migrations/011_rag_chunks.sql — wire after
 * secrets exist; this module does not require pgvector to function.
 */
import { loadRagCorpus } from "./corpus";
import type { RagHit, RagRetrieveOptions } from "./types";

const EMBED_MODEL = process.env.RAG_EMBEDDING_MODEL?.trim() || "text-embedding-3-small";

function embeddingKey(): string | undefined {
  return process.env.OPENAI_API_KEY?.trim() || process.env.EMBEDDING_API_KEY?.trim() || undefined;
}

async function embedTexts(texts: string[]): Promise<number[][]> {
  const key = embeddingKey();
  if (!key) throw new Error("No OPENAI_API_KEY / EMBEDDING_API_KEY for embeddings");
  const res = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: EMBED_MODEL, input: texts }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`embeddings HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  const json = (await res.json()) as { data: { embedding: number[]; index: number }[] };
  return json.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}

function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/** In-memory embedding cache for the process (dev / single instance). */
const vectorCache = new Map<string, number[]>();

async function ensureCorpusVectors(): Promise<Map<string, number[]>> {
  const corpus = loadRagCorpus();
  const keyFor = (c: (typeof corpus)[number]) => `${c.id}:${c.sourceVersion ?? c.text}`;
  const missing = corpus.filter((c) => !vectorCache.has(keyFor(c)));
  if (missing.length === 0) return vectorCache;
  for (let i = 0; i < missing.length; i += 64) {
    const batch = missing.slice(i, i + 64);
    const vectors = await embedTexts(batch.map((c) => `${c.title}\n\n${c.text}`.slice(0, 6000)));
    batch.forEach((c, j) => vectorCache.set(keyFor(c), vectors[j]!));
  }
  return vectorCache;
}

/**
 * Hybrid: blend keyword scores with embedding cosine.
 * Falls back to keywordHits if embedding fails mid-flight.
 */
export async function retrieveHybrid(
  opts: RagRetrieveOptions,
  keywordHits: RagHit[],
): Promise<RagHit[]> {
  const topK = opts.topK ?? 6;
  const [qVec] = await embedTexts([opts.query.slice(0, 2000)]);
  const vectors = await ensureCorpusVectors();
  const corpus = loadRagCorpus();
  const kwMap = new Map(keywordHits.map((h) => [h.chunk.id, h.score]));
  const maxKw = Math.max(1, ...keywordHits.map((h) => h.score));

  const scored: RagHit[] = [];
  for (const chunk of corpus) {
    const vec = vectors.get(`${chunk.id}:${chunk.sourceVersion ?? chunk.text}`);
    if (!vec) continue;
    const emb = cosine(qVec!, vec);
    const kw = (kwMap.get(chunk.id) ?? 0) / maxKw;
    let score = 0.7 * emb + 0.3 * kw;
    if (opts.desk && chunk.desk === opts.desk) score += 0.05;
    if (score > 0.15) scored.push({ chunk, score, method: "hybrid" });
  }
  scored.sort((a, b) => b.score - a.score);
  const hybrid = scored.slice(0, topK);
  return hybrid.length > 0 ? hybrid : keywordHits;
}

/** True when embedding secrets are present and RAG_EMBEDDINGS=1. */
export function embeddingsEnabled(): boolean {
  return process.env.RAG_EMBEDDINGS === "1" && Boolean(embeddingKey());
}
