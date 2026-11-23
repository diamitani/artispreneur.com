import { createHash } from "node:crypto";
import { getSkills } from "../skills/catalog";
import type { RagChunk } from "./types";

export type SourceControls = { revokedChunkIds?: string[]; revokedSourceUrls?: string[] };
/** A release-controlled denylist applies before either lexical or embedding retrieval. */
export function applySourceControls(chunks: RagChunk[], controls: SourceControls): RagChunk[] {
  const ids = new Set(controls.revokedChunkIds ?? []);
  const urls = new Set(controls.revokedSourceUrls ?? []);
  return chunks.filter(c => !ids.has(c.id) && !urls.has(c.sourceUrl));
}
export function sourceVersion(text: string) { return createHash("sha256").update(text).digest("hex"); }

/** Never reintroduce a retired execution playbook from a stale corpus export. */
export function currentSkillChunks(chunks: RagChunk[]): RagChunk[] {
  const skills = new Map(getSkills().map(s => [s.slug, s]));
  return chunks.flatMap(chunk => {
    if (chunk.sourceKind !== "skill_playbook") return [chunk];
    const skill = chunk.skillId ? skills.get(chunk.skillId) : undefined;
    if (!skill) return [];
    const text = `${skill.name}\n\n${skill.blurb}\n\nDeliverables:\n${skill.deliverables.map(s=>`- ${s}`).join("\n")}\n\nAsk first:\n${skill.inputs.map(s=>`- ${s}`).join("\n")}\n\nCurrent playbook:\n${skill.playbook}`;
    return [{...chunk,title:`Skill: ${skill.name}`,text,lastUpdated:"unknown",sourceVersion:sourceVersion(text),provenance:"Current product playbook. This is a workflow description, not evidence of completed execution or current external policy.",sourceVerifiedAt:null}];
  });
}

export function withSourceProvenance(chunk: RagChunk): RagChunk {
  return {...chunk,sourceVersion:chunk.sourceVersion ?? sourceVersion(chunk.text),sourceVerifiedAt:chunk.sourceVerifiedAt ?? null,
    provenance:chunk.provenance ?? (chunk.sourceKind === "academy"
      ? "Existing site lesson excerpt. Canonical Drive module/version, source date, jurisdiction and reuse rights have not been reconciled. Not a verified video transcript or current legal/policy source."
      : "Committed product material. The corpus export date does not establish source freshness or verify external policy.")};
}
