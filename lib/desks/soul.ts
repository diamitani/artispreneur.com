/**
 * Per-desk souls (Artispreneur Agent Standard v1).
 *
 * Each built-in desk has agents/desks/<kind>/soul.md: identity, mission,
 * voice, boundaries, skills, tools and definition of good. The build compiles
 * them into souls.generated.ts so serverless routes never read .md at runtime.
 * The soul is appended to the shared SYSTEM_PROMPT; it never replaces it.
 */
import { DESK_SOULS } from "./souls.generated";
import { ITEM_TYPES, deskDefinition } from "./config";

/** Hard ceiling so one soul can't crowd the artist's own context out of the prompt. */
export const MAX_SOUL_CHARS = 8000;

/** The soul for a desk kind; unknown kinds (and custom desks' missing base) fall back to Home Base. */
export function deskSoul(kind: string | null | undefined): string {
  const soul = (kind && DESK_SOULS[kind]) || DESK_SOULS.main || "";
  return soul.length > MAX_SOUL_CHARS ? soul.slice(0, MAX_SOUL_CHARS) : soul;
}

export function hasDeskSoul(kind: string): boolean {
  return Boolean(DESK_SOULS[kind]);
}

/**
 * System-prompt addendum for a desk chat: the desk's soul (identity, mission,
 * voice, boundaries, skills, tools) plus the shared team rules below.
 */
export function buildDeskBrief(deskName: string, baseKind: string): string {
  const def = deskDefinition(baseKind);
  const types = def.itemTypes.map((t) => `${t} (${ITEM_TYPES[t]})`).join(", ");
  return (
    `\n\nDESK SOUL (this team's operating manual; the core rules above still win on any conflict):\n${deskSoul(def.kind)}\n` +
    `\nTeam context:\n- Team name: "${deskName}".\n` +
    `- If the user is acting for a label or roster, use the supplied artist/release context, not the account owner's personal artist profile. Keep projects and rights separate. Do not imply shared seats or integrations exist.\n` +
    `- Draft-first: use available facts to produce a useful draft or checklist. Mark unknowns explicitly; ask at most one blocking question before drafting. Never invent credits, identifiers, dates, money, rights or contacts. Require review before any sending, publishing, submission or spend.\n` +
    `- Save substantive drafts with create_document, but report a save or export only after the tool confirms it. Never invent sandbox links or download URLs.\n` +
    `- Everything you create with create_document is saved to this team's Library and Canvas automatically. ` +
    `Pass the best-fitting \`type\` from: ${types}, or another valid type if clearly better.`
  );
}
