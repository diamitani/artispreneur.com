/** Server-only by convention — import from API routes / scripts, not client components. */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { RagChunk } from "./types";

let cached: RagChunk[] | null = null;

function corpusPath(): string {
  return join(process.cwd(), "content", "rag", "corpus.json");
}

/**
 * Load the committed RAG corpus. Returns [] if missing (graceful — chat still works).
 */
export function loadRagCorpus(): RagChunk[] {
  if (cached) return cached;
  const path = corpusPath();
  if (!existsSync(path)) {
    console.warn("[rag] content/rag/corpus.json missing — retrieval disabled until export.");
    cached = [];
    return cached;
  }
  try {
    const raw = JSON.parse(readFileSync(path, "utf-8")) as { chunks?: RagChunk[] } | RagChunk[];
    cached = Array.isArray(raw) ? raw : (raw.chunks ?? []);
    return cached;
  } catch (err) {
    console.error("[rag] failed to load corpus:", err instanceof Error ? err.message : err);
    cached = [];
    return cached;
  }
}

/** Test helper — force reload after export. */
export function clearRagCorpusCache(): void {
  cached = null;
}

export function getRagCorpusMeta(): { count: number; path: string; loaded: boolean } {
  const chunks = loadRagCorpus();
  return { count: chunks.length, path: corpusPath(), loaded: chunks.length > 0 };
}
