import { NextRequest, NextResponse } from "next/server";
import { streamText, stepCountIs } from "ai";
import { paidModel, userModel } from "@/lib/ai/provider";
import { getUserKey } from "@/lib/ai/user-key";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { MASTER_ROSTR_SYSTEM_PROMPT, getMasterRostrTools } from "@/lib/rostr/master-agent";
import { truthGuard } from "@/lib/rostr/truth-guard";
import { getRuntimeWorkspaceTools } from "@/lib/rostr/runtime-agent-tools";
import { getActiveWorkspace, loadUserWorkspaces } from "@/lib/rostr/workspaces";
import { formatArtistContextForSystem, getArtistContext } from "@/lib/artist-context";
import {
  createContactsTool,
  createFindAppActionsTool,
  createRunAppActionTool,
  createSubmissionsTool,
} from "@/app/api/chat/app-tools";
import { activeToolkitSlugs, listConnectedAccounts } from "@/lib/composio";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const user = isSupabaseConfigured() ? await getRequestUser().catch(() => null) : null;
    let credential = null;
    if (user) {
      credential = await getUserKey(user.id).catch(() => null);
    }

    const body = await req.json();
    const messages = body.messages || [];
    const mode = typeof body.mode === "string" ? body.mode : "pop";
    const requestedWorkspaceId = typeof body.workspaceId === "string" ? body.workspaceId : undefined;
    const activeSkillSlug = typeof body.skillSlug === "string" ? body.skillSlug.trim() : "";

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "At least one message is required." }, { status: 400 });
    }

    const lastMsg = messages[messages.length - 1]?.content || "";
    const isCreative = mode === "creative";
    const truthAudit = truthGuard.inspect(typeof lastMsg === "string" ? lastMsg : "", {
      isCreativeMode: isCreative,
    });

    // Model selection via Vercel AI SDK (supports user BYOK, AI Gateway, or local Ollama fallback)
    let model;
    if (credential) {
      model = userModel(credential);
    } else {
      const preferred = process.env.AI_MODEL?.trim() || "openai/gpt-4o-mini";
      try {
        model = paidModel(preferred);
      } catch {
        model = paidModel("google/gemini-2.5-flash");
      }
    }

    let workspaceBanner = "";
    let artistContextBlock = "";
    let connectedAppsLine = "";
    let workspaceTools: Record<string, any> = {};

    if (user && isSupabaseConfigured()) {
      const sb = createServiceClient();
      const [bundle, artistCtx, composioAccounts] = await Promise.all([
        loadUserWorkspaces(sb, user.id).catch(() => null),
        getArtistContext(sb, user.id).catch(() => null),
        listConnectedAccounts(user.id).catch(() => ({ configured: false as const })),
      ]);

      const ws = bundle
        ? (requestedWorkspaceId
            ? bundle.workspaces.find((w) => w.id === requestedWorkspaceId) ?? getActiveWorkspace(bundle)
            : getActiveWorkspace(bundle))
        : null;

      if (ws) {
        workspaceBanner = `\n[USER WORKSPACE STATE]\n- Workspace: ${ws.name} (id=${ws.id}, mode=${ws.mode})\n- Roster seats: ${ws.rosterSeats}${ws.rosterArtists.length ? ` (${ws.rosterArtists.join(", ")})` : ""}\n- Active ROSTR skills (${ws.activeSkills.length}): ${ws.activeSkills.join(", ")}\n- Saved workspace tasks: ${ws.tasks.length}\n`;
      }
      if (artistCtx) {
        artistContextBlock = formatArtistContextForSystem(artistCtx);
      }
      if (composioAccounts.configured) {
        const activeSlugs = activeToolkitSlugs(composioAccounts.accounts);
        connectedAppsLine =
          activeSlugs.length > 0
            ? `\n[COMPOSIO CONNECTED APPS]: ${activeSlugs.join(", ")} (Use find_app_actions & run_app_action; reads run immediately, writes queue for user approval.)\n`
            : "\n[COMPOSIO]: No apps connected yet. Direct user to /app/connections to link Gmail, Drive, Calendar, or Spotify.\n";
      }

      const turn = {
        turnId: crypto.randomUUID(),
        latestUserText: typeof lastMsg === "string" ? lastMsg : "",
      };

      workspaceTools = {
        ...getRuntimeWorkspaceTools({ userId: user.id, sb, workspaceId: ws?.id }),
        find_app_actions: createFindAppActionsTool({ userId: user.id, sb, deskId: null }),
        run_app_action: createRunAppActionTool({ userId: user.id, sb, deskId: null }),
        manage_contacts: createContactsTool({ userId: user.id, sb, ...turn }),
        manage_submissions: createSubmissionsTool({ userId: user.id, sb, ...turn }),
      };
    }

    const baseTools = getMasterRostrTools();
    const tools = credential ? {} : { ...baseTools, ...workspaceTools };

    const systemPrompt = `${MASTER_ROSTR_SYSTEM_PROMPT}

[ACTIVE CONSOLE MODE: ${mode.toUpperCase()}]
- Creative Warmth Status: ${isCreative ? "UNRESTRICTED (Allow vivid imagination, speculative concepts, warm prose)" : "STANDARD"}
- Operational Data Rigor: ${isCreative ? "Lenient on creative lyrics/bios" : "STRICT ZERO-TOLERANCE on emails, phone numbers, venue street addresses, confirmed tour dates, and royalty split percentages"}
- Active Skill Hint: ${activeSkillSlug || "auto-select via run_rostr_skill_playbook or list_or_activate_rostr_skill"}
- Platform Heritage: Artispreneur · Art Means Business · Diamitani Industries, Inc.
${workspaceBanner}${connectedAppsLine}${artistContextBlock}
${truthAudit.userFacingNotice ? `\n[CALIBRATED TRUTH NOTICE]: ${truthAudit.userFacingNotice}\n` : ""}
`;

    const result = await streamText({
      model,
      system: systemPrompt,
      messages,
      tools,
      stopWhen: stepCountIs(10),
      maxOutputTokens: 3200,
    });

    return result.toTextStreamResponse({
      headers: {
        "x-rostr-wholeness": "1.00",
        "x-rostr-mode": mode,
        "x-rostr-truth-severity": truthAudit.severity,
      },
    });
  } catch (err: any) {
    console.error("[api/rostr/chat] error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error in Master ROSTR Agent" },
      { status: 500 },
    );
  }
}
