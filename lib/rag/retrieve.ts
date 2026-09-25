/** Server-only by convention — import from API routes / scripts, not client components. */
import { loadRagCorpus } from "./corpus";
import type { RagChunk, RagHit, RagRetrieveOptions, RagSourceKind } from "./types";

const STOP = new Set([
  "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with",
  "is", "are", "was", "were", "be", "been", "being", "have", "has", "had", "do", "does",
  "did", "will", "would", "could", "should", "may", "might", "can", "i", "me", "my",
  "we", "you", "your", "it", "its", "this", "that", "these", "those", "what", "how",
  "when", "where", "who", "which", "about", "into", "from", "as", "by", "not", "no",
]);

/** Tokenize for keyword retrieval (weekend FTS stand-in). */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9$%/.\-]+/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter((t) => t.length >= 2 && !STOP.has(t));
}

function scoreChunk(tokens: string[], chunk: RagChunk, desk?: string | null, prefer?: Set<RagSourceKind>): number {
  if (tokens.length === 0) return 0;
  const titleTokens = new Set(tokenize(chunk.title));
  const kwTokens = new Set((chunk.keywords ?? []).flatMap(tokenize));
  const body = chunk.text.toLowerCase();
  let score = 0;
  for (const t of tokens) {
    if (titleTokens.has(t)) score += 4;
    if (kwTokens.has(t)) score += 3;
    // Count body occurrences (cap to avoid long-lesson domination)
    let hits = 0;
    let idx = 0;
    while (hits < 5) {
      const found = body.indexOf(t, idx);
      if (found === -1) break;
      hits += 1;
      idx = found + t.length;
    }
    score += hits;
  }
  if (desk && chunk.desk === desk) score += 2;
  if (prefer?.has(chunk.sourceKind)) score += 1.5;
  // Normalize lightly by query length
  return score / Math.sqrt(tokens.length);
}

/**
 * Keyword / lexical retrieval over the committed corpus.
 * Always available offline — no embedding secrets required.
 */
export function retrieveKeyword(opts: RagRetrieveOptions): RagHit[] {
  const topK = opts.topK ?? 6;
  const tokens = tokenize(opts.query);
  if (tokens.length === 0) return [];
  const prefer = opts.preferKinds ? new Set(opts.preferKinds) : undefined;
  const corpus = loadRagCorpus();
  const scored: RagHit[] = [];
  for (const chunk of corpus) {
    const score = scoreChunk(tokens, chunk, opts.desk, prefer);
    if (score > 0) scored.push({ chunk, score, method: "keyword" });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

/**
 * Main retrieve entry. Tries embedding hybrid when RAG_EMBEDDINGS=1 and
 * OPENAI_API_KEY (or EMBEDDING_API_KEY) is set; otherwise keyword-only.
 */
export async function retrieve(opts: RagRetrieveOptions): Promise<RagHit[]> {
  const keywordHits = retrieveKeyword(opts);
  const useEmbed =
    process.env.RAG_EMBEDDINGS === "1" &&
    Boolean(process.env.OPENAI_API_KEY?.trim() || process.env.EMBEDDING_API_KEY?.trim());

  if (!useEmbed) return keywordHits;

  try {
    const { retrieveHybrid } = await import("./embeddings");
    return await retrieveHybrid(opts, keywordHits);
  } catch (err) {
    console.warn(
      "[rag] embedding retrieve failed, using keyword:",
      err instanceof Error ? err.message : err,
    );
    return keywordHits;
  }
}
