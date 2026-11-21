/**
 * RAG chunk schema for the Artispreneur Manager (WL-5).
 * Corpus is exported by scripts/rag/export-corpus.ts into content/rag/.
 */

export type RagSourceKind =
  | "academy"
  | "free_package"
  | "desk_playbook"
  | "skill_playbook"
  | "pricing"
  | "label_ops";

export interface RagChunk {
  id: string;
  title: string;
  /** Desk this content primarily serves (main|business|press|release|booking|content|null). */
  desk: string | null;
  /** Related Artist Shop skill slug when applicable. */
  skillId: string | null;
  sourceKind: RagSourceKind;
  /** Public or in-app URL artists can open. */
  sourceUrl: string;
  /** ISO date when the source was last updated / exported. */
  lastUpdated: string;
  /** Body hash identifies source changes; not an approval or freshness check. */
  sourceVersion?: string;
  sourceVerifiedAt?: string | null;
  provenance?: string;
  /** Plain text body used for retrieval + prompt context. */
  text: string;
  /** Optional search keywords (boosted in keyword retrieval). */
  keywords?: string[];
}

export interface RagHit {
  chunk: RagChunk;
  score: number;
  /** Why this hit (keyword | embedding | hybrid). */
  method: "keyword" | "embedding" | "hybrid";
}

export interface RagRetrieveOptions {
  query: string;
  topK?: number;
  desk?: string | null;
  /** Prefer these source kinds (ordering boost, not hard filter). */
  preferKinds?: RagSourceKind[];
}
