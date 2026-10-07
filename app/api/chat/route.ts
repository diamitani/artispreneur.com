import { NextRequest, NextResponse } from "next/server";
import { getUserKey } from "@/lib/ai/user-key";
import { userModel, paidModel, providerError } from "@/lib/ai/provider";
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
import { logRun, safeTokens } from "@/lib/cost";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { CHAT_RESERVE_TOKENS } from "@/lib/budgets";
import { reservePaidAi, settlePaidAi } from "@/lib/ai/paid-budget";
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
import { retrieve, formatRagContext, ragCitationSummary } from "@/lib/rag";

interface IncomingMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

const MOCK_TEXT = (userText: string) =>
  `> **Mock mode** — no AI_GATEWAY_API_KEY is configured, so this is a placeholder response, not AI output. Connect the key for live generation.\n\n` +
  `Here's what I'd do with: “${userText.slice(0, 140)}${userText.length > 140 ? "…" : ""}”\n\n` +
  `1. Pick the service from the menu (captions → Visual Content Engine; booking pitch → Venue Finder + Pitch Sequences; EPK → EPK Builder; release plan → Release Engine; royalties → Royalty Registration / PRO claiming).\n\n` +
  `2. Pull your catalog context (tracks, ISRCs, splits) so the output is personal, not generic.\n\n` +
  `3. Generate the deliverable and offer the next step — e.g. captions now, video concept next.\n\n` +
  `Ask me again once AI_GATEWAY_API_KEY is set and you'll get the real thing.`;

/**
 * Honest, clearly-labeled mock response when no AI key is configured.
 * Streams it in chunks so the client still exercises its streaming path.
 */
function mockStream(body: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const words = body.split(/(?<=\s)/); // keep whitespace attached
  let i = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i >= words.length) {
        controller.close();
        return;
      }
      // Stream ~6 words per tick to simulate token flow.
      const chunk = words.slice(i, i + 6).join("");
      i += 6;
      controller.enqueue(encoder.encode(chunk));
    },
  });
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
  const settle = async (actual: number) => { if (!credential && !settled) { settled = true; await settlePaidAi(user.id, CHAT_RESERVE_TOKENS, actual).catch(() => {}); } };
  const budget = credential ? { allowed: true, storeError: false, needsKey: false } : await reservePaidAi(user.id, CHAT_RESERVE_TOKENS);
  if (!budget.allowed) {
    if (budget.needsKey) return NextResponse.json({ error: "Free AI needs your own key. Add it in Settings, or choose an Artispreneur AI plan." }, { status: 402 });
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

  const messages = (body.messages ?? [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  if (messages.length === 0) {
    await settle(0);
    return NextResponse.json({ error: "At least one message is required." }, { status: 400 });
  }
  const lastUserText = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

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

  // --- Artist profile + private uploaded source material (personalize agents) ---
  if (isSupabaseConfigured()) {
    try {
      const sb = desk?.sb ?? createServiceClient();
      const artistContext = await getArtistContext(sb, user.id);
      system += formatArtistContextForSystem(artistContext);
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

  // --- Mock mode: honest placeholder, clearly labeled, no faked AI ---
  if (!apiKey && !credential) {
    const text = MOCK_TEXT(lastUserText);
    await logRun({
      endpoint: "/api/chat",
      service: deskKind,
      userId: user.id,
      tokensIn: 0,
      tokensOut: 0,
      mock: true,
      status: "complete",
      inputSummary: { messageCount: messages.length, ragCitations },
    });
    await settle(0);
    if (desk?.conversationId) {
      await recordAssistantTurn(desk.sb, user.id, desk.conversationId, text).catch(() => undefined);
    }
    return new Response(mockStream(text), {
      headers: { "content-type": "text/plain; charset=utf-8", ...convHeaders },
    });
  }

  // --- Live mode: stream via AI Gateway ---
  const modelId = credential ? (credential.provider === "google" ? "google/gemini-2.5-flash" : "openai/gpt-4o-mini") : agentModelId();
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

INSTRUCTION: Based on the System One Assessment above, you MUST adopt the persona of the 'Assigned Team Routing' and immediately execute the 'High-Confidence Skill Match' using your tools if 'Execution Readiness' is 'READY TO EXECUTE'. Do not ask for permission if the skill is matched and ready.`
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
            // The contacts CRM: the system of record for outreach.
            [CONTACTS_TOOL_NAME]: createContactsTool({ sb: skillGate.sb, userId: user.id }),
            [SUBMISSIONS_TOOL_NAME]: createSubmissionsTool({ sb: skillGate.sb, userId: user.id }),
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
    const result = await streamText({
      model,
      system: credential ? `${credential.provider === "google" ? SYSTEM_PROMPT : system}\nBYOK mode: Return a facts-only review draft. No tools are available. Never claim to save, send, publish, verify, pay or perform an action. Never invent facts. Ask for missing facts.` : dynamicSystemPrompt,
      messages,
      // BYOK is review-only. No helper models, paid sandbox or backend AI tools.
      tools: credential ? {} : tools,
      stopWhen: stepCountIs(credential ? 1 : 10),
      maxOutputTokens: 1800,
      // Do not export BYOK prompts, headers or credentials via telemetry.
      telemetry: { functionId: deskKind, isEnabled: !credential },
      onError: async () => { /* Keep the conservative reservation when usage is unknown. */ },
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
        await settle(tokensIn + tokensOut);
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
    return result.toUIMessageStreamResponse({ headers: convHeaders, onError: error => credential ? providerError(error).message : "AI request failed. Try again later." });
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
