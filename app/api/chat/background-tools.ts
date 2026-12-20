/**
 * The tool subset a background job may call, built from the SAME factories
 * live chat uses (so behaviour, gates and file storage are identical).
 *
 * Two callers:
 *   - /api/chat: turns these into JSON-schema specs for the job
 *   - /api/agent-jobs/tools: the runtime's signed tool bridge executes one
 *     of them for the job's artist (no browser session there, so the
 *     contexts are rebuilt from the user id)
 */
import type { ToolSet } from "ai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BACKGROUND_TOOL_NAMES, isBackgroundTool } from "@/lib/agent/background";
import { getTier } from "@/lib/entitlements";
import { getOwnedDesk, isUuid } from "@/lib/desks/server";
import { agentDisplayName } from "@/lib/desks/config";
import { getSkillAccessMap } from "@/lib/skills/access";
import {
  DIRECTORY_TOOL_NAME,
  DOCUMENT_TOOL_NAME,
  EPK_BUILD_TOOL_NAME,
  EPK_VALIDATE_TOOL_NAME,
  EPK_VARIANT_TOOL_NAME,
  SANDBOX_COMPILER_TOOL_NAME,
  USE_SKILL_TOOL_NAME,
  createDirectorySearchTool,
  createDocumentTool,
  createEpkBuildTool,
  createEpkValidateTool,
  createEpkVariantTool,
  createSandboxCompilerTool,
  createUseSkillTool,
  type ChatToolContext,
  type DeskSaveContext,
  type SkillGate,
} from "./tools";
import { CREATE_FILE_TOOL_NAME, createFileTool, type FileToolContext } from "./file-tools";
import { GET_PROFILE_TOOL_NAME, GET_ROADMAP_TOOL_NAME, createGetProfileTool, createGetRoadmapTool } from "./roadmap-tools";
import { createResearchTools } from "./research-tools";

export interface BackgroundToolContext {
  userId: string;
  toolCtx: ChatToolContext | null;
  desk: DeskSaveContext | null;
  skillGate: SkillGate | null;
  files: FileToolContext;
}

export function backgroundToolSet(ctx: BackgroundToolContext): ToolSet {
  const desk = ctx.desk ?? undefined;
  const gate = ctx.skillGate ?? undefined;
  // Same read-only research tools live chat uses, so every backend agent
  // (chat, desks, background jobs) searches through the one core chain in
  // lib/agent/web-search.ts. Only these two are picked; the rest of the
  // research factory (planning, artwork, code ZIPs) stays in live chat.
  const research = createResearchTools({ desk: ctx.desk, userId: ctx.userId, sb: ctx.files.sb });
  const set: ToolSet = {
    web_search: research.web_search,
    fetch_web_page: research.fetch_web_page,
    ...(ctx.toolCtx ? { [DIRECTORY_TOOL_NAME]: createDirectorySearchTool(ctx.toolCtx) } : {}),
    [DOCUMENT_TOOL_NAME]: createDocumentTool(desk, gate),
    [SANDBOX_COMPILER_TOOL_NAME]: createSandboxCompilerTool(ctx.files),
    [CREATE_FILE_TOOL_NAME]: createFileTool(ctx.files),
    [EPK_VARIANT_TOOL_NAME]: createEpkVariantTool(),
    [EPK_VALIDATE_TOOL_NAME]: createEpkValidateTool(),
    [EPK_BUILD_TOOL_NAME]: createEpkBuildTool(desk, gate),
    ...(ctx.skillGate
      ? {
          [USE_SKILL_TOOL_NAME]: createUseSkillTool(ctx.skillGate),
          [GET_ROADMAP_TOOL_NAME]: createGetRoadmapTool({ sb: ctx.skillGate.sb, userId: ctx.userId }),
          [GET_PROFILE_TOOL_NAME]: createGetProfileTool({ sb: ctx.skillGate.sb, userId: ctx.userId }),
        }
      : {}),
  };
  // Belt and braces: nothing outside the allow-list, whatever the factories add later.
  for (const name of Object.keys(set)) if (!isBackgroundTool(name)) delete set[name];
  return set;
}

/** Rebuild every tool context for one artist from the service client (tool bridge). */
export async function backgroundToolContextFor(
  sb: SupabaseClient,
  userId: string,
  meta: { deskId?: string | null; conversationId?: string | null },
): Promise<BackgroundToolContext> {
  const { hasDirectoryUnlock } = await import("@/lib/entitlements");
  const [tier, access, contacts] = await Promise.all([
    getTier(sb, userId).catch(() => "free" as const),
    getSkillAccessMap(sb, userId).catch(() => null),
    hasDirectoryUnlock(sb, userId).catch(() => false),
  ]);
  let desk: DeskSaveContext | null = null;
  if (isUuid(meta.deskId)) {
    const { data: row } = await getOwnedDesk(sb, userId, meta.deskId);
    if (row) {
      desk = {
        sb,
        userId,
        deskId: row.id,
        deskName: agentDisplayName(row.name, row.kind),
        conversationId: isUuid(meta.conversationId) ? meta.conversationId : null,
      };
    }
  }
  return {
    userId,
    toolCtx: { sb, contacts },
    desk,
    skillGate: access ? { sb, userId, access } : null,
    files: { sb, userId, tier, deskId: desk?.deskId ?? null },
  };
}

export { BACKGROUND_TOOL_NAMES };
