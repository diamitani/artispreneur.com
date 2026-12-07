/** Server-only by convention — import from API routes / scripts, not client components. */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { RagChunk } from "./types";
import {applySourceControls,currentSkillChunks,withSourceProvenance,type SourceControls} from "./provenance";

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
    cached = (Array.isArray(raw) ? raw : (raw.chunks ?? [])).map((chunk) => {
      if (chunk.sourceKind !== "pricing") return chunk;
      return { ...chunk, text: `Directory contacts and CSV are free for signed-in artists. Artist Shop skills are free within account allowances. Pricing ladder (Patrick, 2026-10-28; all billed monthly unless noted): Free is $0 forever. All-Access is $9.99 per month, billed monthly. Pro is $200 per month, billed monthly, and includes everything in All-Access, plus 20x token capacity, priority processing and expanded allowances. Label is planned and waitlist only at $25 per seat per month, billed monthly, not available for purchase. Label multi-artist context, team seats and roster analytics are planned. Starting a music business: IRS EIN cost is $0. Government and third-party fees vary; check the official source. Saving a draft does not file or register anything. Check /pricing and /free for current access. Unknown costs stay unknown.`, lastUpdated: "2026-10-28" };
    });
    const controlsPath = join(process.cwd(), "content", "rag", "source-controls.json");
    // Invalid control data fails the whole source load closed, never ignores a revocation.
    const controls = existsSync(controlsPath) ? JSON.parse(readFileSync(controlsPath,"utf8")) as SourceControls : {};
    for (const value of [controls.revokedChunkIds,controls.revokedSourceUrls]) {
      if (value !== undefined && (!Array.isArray(value) || value.some(v=>typeof v!=="string"))) throw new Error("Invalid source controls");
    }
    cached = applySourceControls(currentSkillChunks(cached).map(withSourceProvenance),controls);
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
