/**
 * Agent souls (Artispreneur Agent Standard v1).
 *
 * Each agent on the artist's AI team (Manager, Business Manager, Publicist,
 * Release Manager, Booking Agent, Content Director, Outreach Manager) has
 * agents/team/<role>.soul.md: identity, mission,
 * voice, boundaries, skills, tools and definition of good. The build compiles
 * them into souls.generated.ts so serverless routes never read .md at runtime.
 * The soul is appended to the shared SYSTEM_PROMPT; it never replaces it.
 */
import { DESK_SOULS } from "./souls.generated";
import { ITEM_TYPES, deskDefinition } from "./config";
import { specialistBrief } from "../agents/specialists";
import { workflowBrief } from "../agents/workflows";

/** Hard ceiling so one soul can't crowd the artist's own context out of the prompt. */
export const MAX_SOUL_CHARS = 8000;

/** The soul for an agent id; unknown ids (and custom agents' missing base) fall back to the Manager. */
export function deskSoul(kind: string | null | undefined): string {
  const soul = (kind && DESK_SOULS[kind]) || DESK_SOULS.main || "";
  return soul.length > MAX_SOUL_CHARS ? soul.slice(0, MAX_SOUL_CHARS) : soul;
}

export function hasDeskSoul(kind: string): boolean {
  return Boolean(DESK_SOULS[kind]);
}

/**
 * System-prompt addendum for a chat with one agent on the team: its soul (identity, mission,
 * voice, boundaries, skills, tools) plus the shared team rules below.
 */
export function buildDeskBrief(deskName: string, baseKind: string): string {
  const def = deskDefinition(baseKind);
  const types = def.itemTypes.map((t) => `${t} (${ITEM_TYPES[t]})`).join(", ");
  return (
    `\n\nAGENT SOUL (your role on the artist's AI agent team; the core rules above still win on any conflict):\n${deskSoul(def.kind)}\n${workflowBrief(def.kind)}${specialistBrief(def.kind)}` +
    `\nAgent context:\n- You are "${deskName}" on the artist's AI agent team${deskName === def.name ? "" : ` (role: ${def.name})`}.\n` +
    `- If the user is acting for a label or roster, use the supplied artist/release context, not the account owner's personal artist profile. Keep projects and rights separate. Do not imply shared seats or integrations exist.\n` +
    `- Draft-first: use available facts to produce a useful draft or checklist. Mark unknowns explicitly; ask at most one blocking question before drafting. Never invent credits, identifiers, dates, money, rights or contacts. Require review before any sending, publishing, submission or spend.\n` +
    `- Save substantive drafts with create_document, but report a save or export only after the tool confirms it. Never invent sandbox links or download URLs.\n` +
    `- Everything you create with create_document is saved to this agent's Library and Canvas automatically. ` +
    `Pass the best-fitting \`type\` from: ${types}, or another valid type if clearly better.`
  );
}

/**
 * System-prompt addendum when the artist attaches a team specialist to the
 * one chat from the composer's + menu: that agent's soul for this
 * conversation, without the desk-library claims (inline chats have no desk
 * save context, so documents save to the artist's main Library instead).
 */
export function buildInlineSpecialistBrief(baseKind: string): string {
  const def = deskDefinition(baseKind);
  return (
    `\n\nAGENT SOUL (for this conversation you are "${def.name}" on the artist's AI agent team; the core rules above still win on any conflict):\n${deskSoul(def.kind)}\n${workflowBrief(def.kind)}${specialistBrief(def.kind)}` +
    `\nAgent context:\n- The artist attached you to the main chat from the + menu. Answer as ${def.name}; when a request sits outside your scope, say which teammate on the AI team handles it.\n` +
    `- Draft-first: use available facts to produce a useful draft or checklist. Mark unknowns explicitly; ask at most one blocking question before drafting. Never invent credits, identifiers, dates, money, rights or contacts. Require review before any sending, publishing, submission or spend.\n`
  );
}
