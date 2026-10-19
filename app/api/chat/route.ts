import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { propagateAttributes } from "@langfuse/tracing";
import { flushLangfuse } from "@/lib/observability/langfuse";
import { getUserKey } from "@/lib/ai/user-key";
import { userModel, userModelId, paidModel, providerError } from "@/lib/ai/provider";
import { streamText, stepCountIs } from "ai";
import {
  DIRECTORY_TOOL_NAME,
  DOCUMENT_TOOL_NAME,
  EPK_VARIANT_TOOL_NAME,
  EPK_VALIDATE_TOOL_NAME,
  VIDEO_TOOL_NAME,
  USE_SKILL_TOOL_NAME,
  SUB_AGENT_TOOL_NAME,
  SANDBOX_COMPILER_TOOL_NAME,
  COMPUTER_USE_TOOL_NAME,
  createDirectorySearchTool,
  createVideoTool,
  createUseSkillTool,
  createSubAgentTool,
  type SkillGate,
  createDocumentTool,
  createEpkVariantTool,
  createEpkValidateTool,
  createEpkBuildTool,
  EPK_BUILD_TOOL_NAME,
  createSandboxCompilerTool,
  createComputerUseTool,
  getChatToolContext,
  type DeskSaveContext,
  CATALOGUE_INGEST_TOOL_NAME,
  CATALOGUE_SPLITS_TOOL_NAME,
  CATALOGUE_EXPORT_TOOL_NAME,
  createCatalogueIngestTool,
  createSplitSheetTool,
  createCatalogueExportTool,
} from "./tools";
import {
  CONTACTS_TOOL_NAME,
  SUBMISSIONS_TOOL_NAME,
  FIND_APP_ACTIONS_TOOL_NAME,
  RUN_APP_ACTION_TOOL_NAME,
  createContactsTool,
  createSubmissionsTool,
  createFindAppActionsTool,
  createRunAppActionTool,
} from "./app-tools";
import { isConfigured as appsConfigured } from "@/lib/composio";
import { evaluateArtistIntent, evaluateSkillIntent } from "@/lib/agent/jev";
import { getTier } from "@/lib/entitlements";
import { knownUsageTotal } from "@/lib/ai/known-usage";
import { logRun, safeTokens } from "@/lib/cost";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { CHAT_RESERVE_TOKENS } from "@/lib/budgets";
import { reservePaidAi, settlePaidAi } from "@/lib/ai/paid-budget";
import { gatewayCostUsd, settleRunCredits } from "@/lib/credits/server";
import { noAiResponse } from "@/lib/credits/no-ai";
import { SYSTEM_PROMPT } from "@/lib/agent/system-prompt";
import { agentModelId } from "@/lib/agent/model";
import { buildDeskBrief } from "@/lib/desks/config";
import { getSkillAccessMap } from "@/lib/skills/access";
import { buildActiveSkillFocus, buildDeskSkillFocus, buildSkillIndex } from "@/lib/skills/prompt";
import { formatArtistContextForSystem, getArtistContext } from "@/lib/artist-context";
import {
  getOwnedDesk,
  isUuid,
  recordAssistantTurn,
  recordUserTurn,
} from "@/lib/desks/server";
import { retrieveKeyword } from "@/lib/rag/retrieve";
import { buildAccountContext } from "@/lib/agent/account-context";
import { loadArtistState } from "@/lib/roadmap-server";
import { listPendingProposals } from "@/lib/agent/proposals";
import { recentHistory } from "@/lib/agent/history";
import { tierDisplayName } from "@/lib/tiers";
import {
  ADD_ROADMAP_STEP_TOOL_NAME,
  GET_PROFILE_TOOL_NAME,
  GET_ROADMAP_TOOL_NAME,
  UPDATE_ROADMAP_STEP_TOOL_NAME,
  createAddRoadmapStepTool,
  createGetProfileTool,
  createGetRoadmapTool,
  createUpdateRoadmapStepTool,
  type RoadmapWriteCtx,
} from "./roadmap-tools";
import { retrieve, formatRagContext, ragCitationSummary } from "@/lib/rag";

/**
 * Tools a BYOK run may use: they only read/write the artist's own records or
 * run deterministic engines, so they cost Artispreneur nothing. Excluded:
 * sandbox compile, computer use, video render, AI audio ingest, and connected
 * app actions (metered by Composio on our plan).
 */
function costFreeTools(ctx: {
  desk: DeskSaveContext | null;
  skillGate: SkillGate | null;
  toolCtx: Awaited<ReturnType<typeof getChatToolContext>>;
  userId: string;
  turn: Pick<RoadmapWriteCtx, "turnId" | "latestUserText">;
}) {
  const desk = ctx.desk ?? undefined;
  const gate = ctx.skillGate ?? undefined;
  return {
    ...(ctx.toolCtx ? { [DIRECTORY_TOOL_NAME]: createDirectorySearchTool(ctx.toolCtx) } : {}),
    [DOCUMENT_TOOL_NAME]: createDocumentTool(desk, gate, { costFree: true }),
    [EPK_VARIANT_TOOL_NAME]: createEpkVariantTool(),
    [EPK_VALIDATE_TOOL_NAME]: createEpkValidateTool(),
    [EPK_BUILD_TOOL_NAME]: createEpkBuildTool(desk, gate, { costFree: true }),
    [CATALOGUE_SPLITS_TOOL_NAME]: createSplitSheetTool(desk, gate),
    [CATALOGUE_EXPORT_TOOL_NAME]: createCatalogueExportTool(gate),
    ...(ctx.skillGate
      ? {
          [USE_SKILL_TOOL_NAME]: createUseSkillTool(ctx.skillGate),
          [SUB_AGENT_TOOL_NAME]: createSubAgentTool(ctx.skillGate),
          [GET_ROADMAP_TOOL_NAME]: createGetRoadmapTool({ sb: ctx.skillGate.sb, userId: ctx.userId }),
          [GET_PROFILE_TOOL_NAME]: createGetProfileTool({ sb: ctx.skillGate.sb, userId: ctx.userId }),
          [ADD_ROADMAP_STEP_TOOL_NAME]: createAddRoadmapStepTool({ sb: ctx.skillGate.sb, userId: ctx.userId, ...ctx.turn }),
          [UPDATE_ROADMAP_STEP_TOOL_NAME]: createUpdateRoadmapStepTool({ sb: ctx.skillGate.sb, userId: ctx.userId, ...ctx.turn }),
          [CONTACTS_TOOL_NAME]: createContactsTool({ sb: ctx.skillGate.sb, userId: ctx.userId, ...ctx.turn }),
          [SUBMISSIONS_TOOL_NAME]: createSubmissionsTool({ sb: ctx.skillGate.sb, userId: ctx.userId, ...ctx.turn }),
        }
      : {}),
  };
}

interface IncomingMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export async function POST(req: NextRequest) {
  // --- Phase 0 hardening: auth + rate limits + per-user budget ---
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required. Sign in to use Artispreneur chat." },
      { status: 401 },
    );
  }
  const rate = await checkEndpointRateLimit(user.id, "chat");
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.`,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }
  let credential;
  try { credential = await getUserKey(user.id); }
  catch { return NextResponse.json({ error: "Your key settings are unavailable. No AI credits were used." }, { status: 503 }); }
  let settled = false;
  let streamFailed = false;
  // Gateway generation ids for this turn; their real cost settles the credit reservation.
  const generationIds: string[] = [];
  const budget: Awaited<ReturnType<typeof reservePaidAi>> = credential
    ? { allowed: true, storeError: false, needsKey: false }
    : await reservePaidAi(user.id, CHAT_RESERVE_TOKENS);
  const settle = async (actual: number) => {
    if (credential || settled) return;
    settled = true;
    if (budget.credits && budget.reservationId) {
      // A turn that failed before any model call cost nothing; otherwise charge the real cost.
      const cost = generationIds.length === 0 && actual === 0 ? 0 : await gatewayCostUsd(generationIds);
      await settleRunCredits(user.id, budget.reservationId, budget.credits.reserved, cost, modelIdForBilling);
      return;
    }
    await settlePaidAi(user.id, CHAT_RESERVE_TOKENS, actual, budget.reservationId).catch(() => {});
  };
  let modelIdForBilling = agentModelId();
  if (!budget.allowed) {
    if (budget.needsKey) return noAiResponse("needs_key");
    if (budget.creditReason) return noAiResponse(budget.creditReason);
    if (budget.storeError) {
      return NextResponse.json(
        {
          error:
            "Spending controls are temporarily unavailable, so this is paused rather than risking unbudgeted spend. Try again in a few minutes.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Your plan's daily fair-use allowance was reached. It resets at 00:00 UTC." },
      { status: 429 },
    );
  }

  let body: { messages?: IncomingMessage[]; deskId?: unknown; conversationId?: unknown; skillSlug?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    await settle(0);
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  // Restored chats can be long: the model sees the most recent messages only.
  const messages = recentHistory((body.messages ?? [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content })));

  if (messages.length === 0) {
    await settle(0);
    return NextResponse.json({ error: "At least one message is required." }, { status: 400 });
  }
  const lastUserText = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  // One id per request: a write proposed in this turn can only be confirmed in a later one.
  const turn = { turnId: randomUUID(), latestUserText: lastUserText };

  // --- Desk context: brief + saved conversation (desk chats only) ---
  let system = SYSTEM_PROMPT;
  let desk: DeskSaveContext | null = null;
  let deskKind = "chat";
  if (isUuid(body.deskId) && isSupabaseConfigured()) {
    try {
      const sb = createServiceClient();
      const { data: row } = await getOwnedDesk(sb, user.id, body.deskId);
      if (row) {
        const conversationId = await recordUserTurn(
          sb,
          user.id,
          row.id,
          isUuid(body.conversationId) ? body.conversationId : null,
          lastUserText,
        );
        system += buildDeskBrief(row.name, row.base_kind) +
          buildDeskSkillFocus(row.base_kind, row.kind === "custom" ? row.tagline : null);
        desk = { sb, userId: user.id, deskId: row.id, deskName: row.name, conversationId };
        deskKind = `desk:${row.base_kind}`;
      }
    } catch (err) {
      // Saving must never block the answer; the chat still runs unsaved.
      console.error("[api/chat] desk persistence:", err instanceof Error ? err.message : err);
    }
  }
  // --- Account context: date, plan, profile and the real roadmap (Home's source of truth) ---
  // Placed before the skill index so the artist's own data isn't buried.
  if (isSupabaseConfigured()) {
    try {
      const sb = desk?.sb ?? createServiceClient();
      const [state, tier, pending] = await Promise.all([
        loadArtistState(sb, user.id), getTier(sb, user.id), listPendingProposals(sb, user.id),
      ]);
      system += buildAccountContext({
        today: new Date(), planName: tierDisplayName(tier),
        profile: state.profile, roadmap: state.roadmap, unavailable: state.unavailable, pending,
      });
    } catch (err) {
      console.error("[api/chat] account context:", err instanceof Error ? err.message : err);
      system += buildAccountContext({ today: new Date(), planName: "unknown", profile: null, roadmap: null, unavailable: ["profile", "roadmap"] });
    }
  }

  // --- Skills: one agent, many skills, gated by the artist's entitlements ---
  let skillGate: SkillGate | null = null;
  if (isSupabaseConfigured()) {
    try {
      const sb = desk?.sb ?? createServiceClient();
      skillGate = { sb, userId: user.id, access: await getSkillAccessMap(sb, user.id) };
    } catch (err) {
      console.error("[api/chat] skill access:", err instanceof Error ? err.message : err);
    }
  }
  system += buildSkillIndex(skillGate?.access ?? null);

  // --- Active skill from /app/desks/go?skill= (inject playbook instruction) ---
  const skillSlug =
    typeof body.skillSlug === "string" ? body.skillSlug.trim().slice(0, 80) : "";
  if (skillSlug) {
    system += buildActiveSkillFocus(skillSlug);
  }

  // --- Private uploaded source material (the profile itself is in ACCOUNT CONTEXT above) ---
  if (isSupabaseConfigured()) {
    try {
      const sb = desk?.sb ?? createServiceClient();
      const artistContext = await getArtistContext(sb, user.id);
      system += formatArtistContextForSystem({ profile: null, assets: artistContext.assets });
    } catch (err) {
      console.error("[api/chat] artist context:", err instanceof Error ? err.message : err);
    }
  }

  // --- RAG: retrieve Knowledge Base chunks for this turn (keyword; embeddings optional) ---
  let ragCitations: string[] = [];
  try {
    const deskForRag = deskKind.startsWith("desk:") ? deskKind.slice(5) : null;
    const hits = await (credential ? retrieveKeyword : retrieve)({
      query: lastUserText,
      topK: 6,
      desk: deskForRag,
    });
    if (hits.length > 0) {
      system += formatRagContext(hits);
      ragCitations = ragCitationSummary(hits);
    }
  } catch (err) {
    console.error("[api/chat] rag retrieve:", err instanceof Error ? err.message : err);
  }

  const convHeaders: Record<string, string> = desk?.conversationId
    ? { "x-conversation-id": desk.conversationId }
    : {};

  const apiKey = process.env.AI_GATEWAY_API_KEY;

  if (!apiKey && !credential) {
    await settle(0);
    return NextResponse.json({ error: "AI unavailable. Add your own key in Settings or explicitly select the configured Groq starter pilot." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  // --- Live mode: stream via AI Gateway ---
  const modelId = credential ? `${credential.provider}/${userModelId(credential)}` : agentModelId();
  modelIdForBilling = modelId;
  try {
    const model = credential ? userModel(credential) : paidModel(modelId);
    // Directory search is tier-enforced server-side; without Supabase the
    // agent still chats, just without live directory data.
    const toolCtx = await getChatToolContext();
    const userTier = toolCtx?.sb && user ? await getTier(toolCtx.sb, user.id) : "free";
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    
    // TypeSafe AI Integration: Dual-pass evaluation for Department and Skill
    const [jevResult, skillResult] = lastUser && !credential 
      ? await Promise.all([
          evaluateArtistIntent(lastUser.content, userTier),
          evaluateSkillIntent(lastUser.content)
        ])
      : [null, null];

    const isEpkRequest =
      skillResult?.skillSlug === "create-an-epk" || /\b(epk|press kit|media kit|one[- ]sheet)\b/i.test(lastUser?.content ?? "");
    const dynamicSystemPrompt = jevResult || skillResult
      ? `${system}

[System One Jev Assessment]:
- Department: ${jevResult?.department || "general_inquiry"} (confidence: ${Math.round((jevResult?.departmentConfidence || 0) * 100)}%)
- Sandbox Compilation: ${isEpkRequest ? "EPK — deliver with build_complete_epk (designed web page + PDF), not compile_sandbox_deliverable or create_document" : jevResult?.needsSandbox ? "RECOMMENDED — call compile_sandbox_deliverable for PDF/printable deliverables" : "STANDARD"}
- Unverified Claims: ${jevResult?.hasUnverifiedClaims ? "FLAGGED — verify streaming numbers or major press before printing" : "NONE"}
- Entitlement: ${jevResult?.requiresPro ? "PRO FEATURE" : "STANDARD"} (User tier: ${userTier})
- Assigned Team Routing: ${skillResult?.assignedDesk ? skillResult.assignedDesk.toUpperCase() + " TEAM" : "HOME BASE"}
- High-Confidence Skill Match: ${skillResult?.skillSlug ? skillResult.skillSlug : "None detected"}
- Execution Readiness: ${skillResult?.readyToExecute ? "READY TO EXECUTE" : "GATHER MORE CONTEXT"}

INSTRUCTION: Based on the System One Assessment above, you MUST adopt the persona of the 'Assigned Team Routing' and immediately execute the 'High-Confidence Skill Match' using your tools if 'Execution Readiness' is 'READY TO EXECUTE'. Reading, drafting and planning steps need no permission; any change to the artist's account (roadmap, contacts, submissions) still needs their "Go ahead?" first.`
      : system;

    const appCtx = {
      userId: user.id,
      sb: desk?.sb ?? skillGate?.sb ?? toolCtx?.sb ?? null,
      deskId: desk?.deskId ?? null,
    };
    const tools = {
      ...(toolCtx ? { [DIRECTORY_TOOL_NAME]: createDirectorySearchTool(toolCtx) } : {}),
      // Document creation always available: this is how services deliver.
      // In a desk, the document is also saved to the desk Library + Canvas.
      [DOCUMENT_TOOL_NAME]: createDocumentTool(desk ?? undefined, skillGate ?? undefined),
      // Vercel Sandbox compiler for high-fidelity deliverables
      [SANDBOX_COMPILER_TOOL_NAME]: createSandboxCompilerTool(),
      // Computer use / isolated microVM for exact calculations and data processing
      [COMPUTER_USE_TOOL_NAME]: createComputerUseTool(),
      // EPK structure + validation: audience-specific section order and the
      // material-claim gate. Pure config/logic, no backend needed.
      [EPK_VARIANT_TOOL_NAME]: createEpkVariantTool(),
      [EPK_VALIDATE_TOOL_NAME]: createEpkValidateTool(),
      [EPK_BUILD_TOOL_NAME]: createEpkBuildTool(desk ?? undefined, skillGate ?? undefined),
      [VIDEO_TOOL_NAME]: createVideoTool(desk ?? undefined, skillGate ?? undefined),
      // Catana Master Catalogue tools: audio URL ingestion, split sheets, full spreadsheet export
      [CATALOGUE_INGEST_TOOL_NAME]: createCatalogueIngestTool(desk ?? undefined, skillGate ?? undefined),
      [CATALOGUE_SPLITS_TOOL_NAME]: createSplitSheetTool(desk ?? undefined, skillGate ?? undefined),
      [CATALOGUE_EXPORT_TOOL_NAME]: createCatalogueExportTool(skillGate ?? undefined),
      ...(skillGate
        ? {
            [USE_SKILL_TOOL_NAME]: createUseSkillTool(skillGate),
            [SUB_AGENT_TOOL_NAME]: createSubAgentTool(skillGate),
            // The artist's real roadmap and profile (live reads).
            [GET_ROADMAP_TOOL_NAME]: createGetRoadmapTool({ sb: skillGate.sb, userId: user.id }),
            [GET_PROFILE_TOOL_NAME]: createGetProfileTool({ sb: skillGate.sb, userId: user.id }),
            // Roadmap writes: two-turn confirmation (propose, artist says yes, confirm).
            [ADD_ROADMAP_STEP_TOOL_NAME]: createAddRoadmapStepTool({ sb: skillGate.sb, userId: user.id, ...turn }),
            [UPDATE_ROADMAP_STEP_TOOL_NAME]: createUpdateRoadmapStepTool({ sb: skillGate.sb, userId: user.id, ...turn }),
            // The contacts CRM: the system of record for outreach.
            [CONTACTS_TOOL_NAME]: createContactsTool({ sb: skillGate.sb, userId: user.id, ...turn }),
            [SUBMISSIONS_TOOL_NAME]: createSubmissionsTool({ sb: skillGate.sb, userId: user.id, ...turn }),
          }
        : {}),
      // Connected apps (Gmail, Drive, Calendar, socials...). Reads run now;
      // anything outward waits for the artist's Approve press.
      ...(appsConfigured()
        ? {
            [FIND_APP_ACTIONS_TOOL_NAME]: createFindAppActionsTool(appCtx),
            [RUN_APP_ACTION_TOOL_NAME]: createRunAppActionTool(appCtx),
          }
        : {}),
    };
    // BYOK runs on the artist's own key, so it gets every tool that costs
    // Artispreneur nothing (database reads/writes, deterministic engines).
    // Tools that spend our money (sandbox, computer use, video render, paid
    // quality checks, AI audio analysis) stay on the credits path only.
    const byokTools = credential ? costFreeTools({ desk, skillGate, toolCtx, userId: user.id, turn }) : {};
    const streamOnce = () => streamText({
      model,
      system: credential ? `${system}\nBYOK mode: you are running on the artist's own AI key. Use only the tools you have. Never claim to send, publish, pay or perform an action you did not complete with a tool. Never invent facts. Ask for missing facts.` : dynamicSystemPrompt,
      messages,
      tools: credential ? byokTools : tools,
      stopWhen: stepCountIs(10),
      onLanguageModelCallEnd: ({ providerMetadata }) => {
        const id = (providerMetadata?.gateway as { generationId?: unknown } | undefined)?.generationId;
        if (typeof id === "string") generationIds.push(id);
      },
      maxOutputTokens: 1800,
      // Do not export BYOK prompts, headers or credentials via telemetry.
      telemetry: { functionId: deskKind, isEnabled: !credential },
      onError: async () => { streamFailed = true; /* Keep the reservation when usage is unknown. */ },
      // Fired when the stream finishes; the AI SDK awaits this before closing
      // the response, so the rows land reliably.
      onEnd: async ({ usage, steps }) => {
        const tokensIn = safeTokens(usage?.inputTokens);
        const tokensOut = safeTokens(usage?.outputTokens);
        await logRun({
          endpoint: "/api/chat",
          service: deskKind,
          model: modelId,
          userId: user.id,
          tokensIn,
          tokensOut,
          status: "complete",
          inputSummary: {
            messageCount: messages.length,
            stepCount: Array.isArray(steps) ? steps.length : 0,
            ragCitations,
          },
        });
        const actual = knownUsageTotal(streamFailed, usage);
        if (actual !== undefined) await settle(actual);
        // Flush Langfuse spans here: the AI SDK awaits onEnd before closing
        // the response, so traces land reliably on serverless (Next 14 has no
        // after()). No-op when Langfuse is not configured.
        await flushLangfuse();
        if (desk?.conversationId) {
          const text = (steps ?? [])
            .map((s) => s.text?.trim())
            .filter(Boolean)
            .join("\n\n");
          await recordAssistantTurn(desk.sb, user.id, desk.conversationId, text).catch((e) =>
            console.error("[api/chat] save reply:", e instanceof Error ? e.message : e),
          );
        }
      },
    });
    // Langfuse v4 trace attributes: user/session land on every observation in
    // this trace. Paid path only — BYOK calls are never traced (their
    // telemetry stays off above), so wrapping is skipped for credentials.
    const result = credential
      ? await streamOnce()
      : await propagateAttributes(
          {
            traceName: `chat:${deskKind}`,
            userId: user.id,
            ...(desk?.conversationId ? { sessionId: desk.conversationId } : {}),
            metadata: { endpoint: "/api/chat", modelId },
          },
          streamOnce,
        );
    return result.toUIMessageStreamResponse({ headers: convHeaders, onError: error => {
      streamFailed = true;
      // Best effort: settle whatever already ran. settle() is idempotent with onEnd.
      void settle(generationIds.length ? 1 : 0);
      return credential ? providerError(error).message : "AI request failed. Try again later.";
    } });
  } catch (err) {
    const safe = credential ? providerError(err) : { status: 502, message: "AI request failed. Try again later." };
    const message = safe.message;
    await logRun({
      endpoint: "/api/chat",
      service: deskKind,
      userId: user.id,
      tokensIn: 0,
      tokensOut: 0,
      status: "failed",
      inputSummary: { messageCount: messages.length, error: message.slice(0, 200) },
    });
    await settle(0);
    return NextResponse.json(
      { error: message },
      { status: safe.status, headers: convHeaders },
    );
  }
}
