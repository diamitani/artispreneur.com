/**
 * Real dependencies for the MCP executor tools (lib/mcp/executor-tools.ts).
 * Every query is filtered by the bearer's user id. Heavy modules load only
 * after auth, inside the call, so anonymous traffic never touches them.
 */
import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { getSkill } from "@/lib/skills/catalog";
import { CreateRunSchema, createRun, listRuns } from "@/lib/royalties/service";
import type { ExecutorDeps, CatalogRow } from "./executor-tools";

const TRACK_COLUMNS = "id,title,isrc,status,bpm,musical_key,primary_genre,lyrics,audio_file_url,metadata";

export async function executorDeps(userId: string): Promise<ExecutorDeps> {
  const sb = createServiceClient();
  return {
    allowWrite: async () => {
      const { checkEndpointRateLimit } = await import("@/lib/rate-limit");
      return (await checkEndpointRateLimit(userId, "mcp-writes")).allowed;
    },
    getSkillAccess: async () => {
      const { getSkillAccessMap } = await import("@/lib/skills/access");
      return getSkillAccessMap(sb, userId);
    },
    chargeSkill: async (slug, access) => {
      const { chargeSkillDeliverable } = await import("@/lib/skills/access");
      return chargeSkillDeliverable(sb, userId, slug, access);
    },
    skillExists: (slug) => Boolean(getSkill(slug)),
    deskIdFor: async (kind) => {
      const { ensureDefaultDesks } = await import("@/lib/desks/server");
      const err = await ensureDefaultDesks(sb, userId);
      if (err) return null;
      const { data } = await sb.from("desks").select("id").eq("user_id", userId).eq("kind", kind).order("position", { ascending: true }).limit(1).maybeSingle();
      return data ? String(data.id) : null;
    },
    saveItem: async ({ deskId, type, title, body, payload }) => {
      const { saveAgentItem } = await import("@/lib/desks/server");
      return saveAgentItem(sb, { userId, deskId, conversationId: null, type, title, body, payload });
    },
    catalogScopeError: async () => {
      const { catalogScopeError } = await import("@/lib/catana/workspace-safety");
      return catalogScopeError(sb, userId);
    },
    findTrack: async (by) => {
      let q = sb.from("catalog_tracks").select(TRACK_COLUMNS).eq("user_id", userId);
      q = by.id ? q.eq("id", by.id) : q.eq("isrc", by.isrc ?? "");
      const { data } = await q.order("created_at", { ascending: false }).limit(1).maybeSingle();
      return (data as CatalogRow | null) ?? null;
    },
    insertTrack: async (row) => {
      const { data, error } = await sb.from("catalog_tracks").insert({ ...row, user_id: userId }).select(TRACK_COLUMNS).single();
      return error || !data ? null : (data as CatalogRow);
    },
    updateTrack: async (id, updates) => {
      const { data, error } = await sb.from("catalog_tracks").update(updates).eq("id", id).eq("user_id", userId).select(TRACK_COLUMNS).single();
      return error || !data ? null : (data as CatalogRow);
    },
    buildEpk: async (args, access) => {
      // The same tool the in-app agent runs: access check, deterministic
      // pipeline, account save, preview charge. costFree skips the paid
      // quality model call (MCP calls never spend AI credits).
      const { createEpkBuildTool } = await import("@/app/api/chat/tools");
      const t = createEpkBuildTool(undefined, { sb, userId, access }, { costFree: true });
      const schema = t.inputSchema as unknown as { safeParse: (v: unknown) => { success: boolean; data?: unknown; error?: { issues: { path: PropertyKey[]; message: string }[] } } };
      const parsed = schema.safeParse(args);
      if (!parsed.success) {
        const detail = (parsed.error?.issues ?? []).slice(0, 5).map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ");
        throw new Error(`Invalid EPK input: ${detail}`);
      }
      const run = t.execute as unknown as (input: unknown, ctx: unknown) => Promise<Record<string, unknown>>;
      return run(parsed.data, { toolCallId: "mcp", messages: [] });
    },
    validateEpk: async (args) => {
      const { createEpkValidateTool } = await import("@/app/api/chat/tools");
      const t = createEpkValidateTool();
      const run = t.execute as unknown as (input: unknown, ctx: unknown) => Promise<Record<string, unknown>>;
      return run(args, { toolCallId: "mcp", messages: [] });
    },
    listGmailAccounts: async () => {
      const { listConnectedAccounts } = await import("@/lib/composio");
      const listed = await listConnectedAccounts(userId);
      if (!listed.configured) return { configured: false, accounts: [] };
      return {
        configured: true,
        error: listed.error,
        accounts: listed.accounts.filter((a) => a.toolkit_slug === "gmail" && a.status.toUpperCase() === "ACTIVE").map((a) => ({ id: a.id, alias: a.alias })),
      };
    },
    contactOwned: async (contactId) => {
      const { data } = await sb.from("artist_contacts").select("id").eq("id", contactId).eq("user_id", userId).maybeSingle();
      return Boolean(data);
    },
    createPendingAction: async (input) => {
      const { createPendingAction } = await import("@/lib/integrations/server");
      return createPendingAction(sb, { userId, ...input, deskId: null });
    },
    royalties: {
      sb,
      createRun: async (client, uid, input) => {
        const parsed = CreateRunSchema.omit({ taxIdToken: true }).safeParse(input);
        if (!parsed.success) return { ok: false, error: "Check the destination, purpose and profile fields." };
        return createRun(client, uid, parsed.data);
      },
      listRuns,
      sweep: async (client, uid) => {
        const { sweepCatalog } = await import("@/lib/royalties/sweep");
        return sweepCatalog(client, uid);
      },
    },
  };
}
