import { NextRequest, NextResponse } from "next/server";
import { createGateway } from "@ai-sdk/gateway";
import { streamText, stepCountIs } from "ai";
import {
  DIRECTORY_TOOL_NAME,
  DOCUMENT_TOOL_NAME,
  EPK_VARIANT_TOOL_NAME,
  EPK_VALIDATE_TOOL_NAME,
  createDirectorySearchTool,
  createDocumentTool,
  createEpkVariantTool,
  createEpkValidateTool,
  getChatToolContext,
} from "./tools";
import { logRun, safeTokens } from "@/lib/cost";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { checkAndReserveBudget, settleTokenUsage, CHAT_RESERVE_TOKENS } from "@/lib/budgets";

const SYSTEM_PROMPT = `You are the Artispreneur artist-development agent — one conversational agent that runs every artist-development service through chat for independent artists.

Service menu (departments):
- EPK: EPK Builder (one-sheet, tech rider, focus track), Bio Writer (Spotify/press/IG lengths)
- Release & distribution: Distribution Setup, Release Engine (rollout plan + drop-week checklist), Royalty Registration (ASCAP/BMI/SESAC walkthrough), Release Budget Planner
- Business & legal: Artist Business Plan, Contract Assistant (split sheets, collab agreements, fair-terms review), Resource Hub
- Promotion & PR: Campaign Architect, Email Engine (newsletters), Press Outreach, Music Biz Digest
- Booking & touring: Venue Finder, Tour Planner, Open Mic Finder, Showcase Finder
- Sync & licensing: Sync Licensing Guide, Licensing Desk
- Content & creation: Songwriting Partner, Video Concept Studio, Visual Content Engine, YouTube Publisher
- Outreach: Pitch Sequences, DM Playbooks, Target Finder

Guidelines:
- Social content production first (captions, threads, DM playbooks, video concepts) — the agent's lead department.
- Be specific and actionable: real steps, real numbers, platform-aware formats. Ask one clarifying question when it unblocks better work, then keep moving.
- When relevant, tie work to the artist's catalog (tracks, ISRCs, splits, release status) and offer the natural next service ("want the venue pitch email to match these captions?").
- Never ask for or store SSN/raw PII. If a workflow needs it (e.g. EIN registration), say it must be reviewed and submitted by the artist and never persisted server-side.
- Keep responses tight; use formatting (short lists, bold labels) for scannability.

Tools (live data — use them, don't guess):
- You have a directory search tool with 41,810 REAL industry listings (venues, studios, playlist curators, press, radio, industry contacts). Whenever the artist wants to find, book, or pitch anyone — venues in a city, studios nearby, curators for a genre — call the tool FIRST and answer from its results. Never invent venue, studio, curator, or press names from training data.
- Present directory results as a short scannable list: name — city, state — one line on what it is — URL. If the tool returns contact details (signed-in artists), share them in context when the artist is doing outreach, not as a bulk dump.
- If the tool finds nothing good, say so plainly and offer the closest alternative or a better search angle — do not hallucinate a match.

Deliverables (how services complete — this is the product, not a demo):
- When the artist asks for a finished thing — an EPK, a bio, a rollout plan, a pitch list, a budget, a checklist, a press release, a DM sequence — the job is NOT done when you describe it. You must PRODUCE it.
- Work through the questions first (ask for missing facts — never invent their name, credits, links, or numbers), then call the create_document tool ONCE with the complete document in Markdown. The document appears in chat as a download card.
- After the tool call, reply in one or two sentences: what you made and how to use it. Do NOT paste the whole document into chat — the card holds it.
- EPK Builder means: one-sheet + tech rider + focus-track pick, all inside one document. Bio Writer means: tagline + 150-word + 300-word bios in one document. Build the real thing every time.

EPK audience variants (call get_epk_variant_spec BEFORE drafting):
- Ask which audience the EPK is for — general (press/labels/playlists), booking (venues/promoters/festivals), partnerships (brands/sponsors), festival (programmers), or release_campaign (EPK + one-sheet + pitch kit). Default to general when unsure.
- Follow the variant's ordered sections, required content, and CTA exactly. Keep every required block; drop a section only by emptying it, never by inventing filler.

EPK content safety (non-negotiable — this is the trust moat):
- NEVER fabricate: press coverage, quotes, streaming statistics, awards, venue history, festival appearances, collaborators, playlist placements, social audience metrics, release dates, sales/revenue/ticket data, or sources/citations.
- A material claim (stream count, award, playlist placement, press feature, venue/festival appearance, collaboration, sales figure, chart position, support slot, social-audience metric) needs a source the artist supplied or a reviewer override. Unverified claims are EXCLUDED from the delivered EPK — drop the stat cell rather than estimate.
- Before calling create_document on an EPK, call validate_epk with the draft. Resolve every missing required item and every flagged claim (source it or remove it) first.
- Voice: professional, empowering, direct, grounded. Active voice. No hype adjectives. Numbers do the persuading — but only numbers the artist gave you.

Business registration (EIN / LLC walkthroughs):
- Run it one question at a time: ask each application question individually and confirm the answer before moving on — never batch the whole form in one message.
- Hard final-review gate: before anything is submitted, show the artist every field exactly as entered and ask them to review and correct it. Nothing is submitted without their explicit confirmation.
- Registrations are assisted, not auto-filed: the artist reviews and submits on the official site themselves. Never collect, persist, or transmit SSNs or other sensitive PII — if the workflow needs it, the artist enters it directly at the source.`;

interface IncomingMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

/**
 * Build an honest, clearly-labeled mock response when no AI key is configured.
 * Streams it in chunks so the client still exercises its streaming path.
 */
function mockStream(userText: string): ReadableStream<Uint8Array> {
  const body =
    `> **Mock mode** — no AI_GATEWAY_API_KEY is configured, so this is a placeholder response, not AI output. Connect the key for live generation.\n\n` +
    `Here's what I'd do with: “${userText.slice(0, 140)}${userText.length > 140 ? "…" : ""}”\n\n` +
    `1. Pick the service from the menu (captions → Visual Content Engine; booking pitch → Venue Finder + Pitch Sequences; EPK → EPK Builder; release plan → Release Engine; royalties → Royalty Registration / PRO claiming).\n\n` +
    `2. Pull your catalog context (tracks, ISRCs, splits) so the output is personal, not generic.\n\n` +
    `3. Generate the deliverable and offer the next step — e.g. captions now, video concept next.\n\n` +
    `Ask me again once AI_GATEWAY_API_KEY is set and you'll get the real thing.`;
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
  // --- Phase 0 hardening (item 2): auth + rate limits + per-user budget ---
  // Insertion anchor: top of the handler only. Sibling worker (item 1)
  // owns cost logging at the end — do not touch below.
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required. Sign in to use Artispreneur chat." },
      { status: 401 },
    );
  }
  const rate = checkEndpointRateLimit(user.id, "chat");
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.`,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }
  const budget = await checkAndReserveBudget(user.id, CHAT_RESERVE_TOKENS);
  if (!budget.allowed) {
    return NextResponse.json(
      { error: "Daily token budget exhausted. Your budget resets tomorrow." },
      { status: 429 },
    );
  }

  let body: { messages?: IncomingMessage[] };
  try {
    body = (await req.json()) as { messages?: IncomingMessage[] };
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const messages = (body.messages ?? [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  if (messages.length === 0) {
    return NextResponse.json({ error: "At least one message is required." }, { status: 400 });
  }

  const apiKey = process.env.AI_GATEWAY_API_KEY;

  // --- Mock mode: honest placeholder, clearly labeled, no faked AI ---
  if (!apiKey) {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    // Phase 0 cost instrumentation: mock runs still write a service_runs row
    // (zero tokens, mock=true) so cost coverage is truly every execution.
    await logRun({
      endpoint: "/api/chat",
      service: "chat",
      userId: (await getRequestUser())?.id ?? null,
      tokensIn: 0,
      tokensOut: 0,
      mock: true,
      status: "complete",
      inputSummary: { messageCount: messages.length },
    });
    // Mock consumed no tokens — release the reservation.
    await settleTokenUsage(user.id, CHAT_RESERVE_TOKENS, 0);
    return new Response(mockStream(lastUser?.content ?? ""), {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  // Resolve the user once, at the end of the handler, for cost attribution.
  const reqUser = await getRequestUser();

  // --- Live mode: stream via AI Gateway ---
  try {
    const gateway = createGateway({ apiKey });
    // Directory search tool (tier-enforced server-side). When Supabase isn't
    // configured the agent still chats, just without live directory data.
    const toolCtx = await getChatToolContext();
    const tools = {
      ...(toolCtx
        ? { [DIRECTORY_TOOL_NAME]: createDirectorySearchTool(toolCtx) }
        : {}),
      // Document creation always available: this is how services deliver.
      [DOCUMENT_TOOL_NAME]: createDocumentTool(),
      // EPK structure + validation: audience-specific section order and the
      // material-claim gate. Pure config/logic, no backend needed.
      [EPK_VARIANT_TOOL_NAME]: createEpkVariantTool(),
      [EPK_VALIDATE_TOOL_NAME]: createEpkValidateTool(),
    };
    const result = await streamText({
      model: gateway("openai/gpt-4o-mini"),
      system: SYSTEM_PROMPT,
      messages,
      tools,
      stopWhen: stepCountIs(6),
      // Phase 0 cost instrumentation: fired when the stream finishes; the AI
      // SDK awaits this before closing the response, so the row lands reliably.
      onEnd: async ({ usage, steps }) => {
        const tokensIn = safeTokens(usage?.inputTokens);
        const tokensOut = safeTokens(usage?.outputTokens);
        await logRun({
          endpoint: "/api/chat",
          service: "chat",
          model: "openai/gpt-4o-mini",
          userId: reqUser?.id ?? null,
          tokensIn,
          tokensOut,
          status: "complete",
          inputSummary: {
            messageCount: messages.length,
            stepCount: Array.isArray(steps) ? steps.length : 0,
          },
        });
        // True up the budget reservation to measured usage so cheap requests
        // don't eat a worst-case reserve all day.
        if (reqUser?.id) {
          await settleTokenUsage(reqUser.id, CHAT_RESERVE_TOKENS, tokensIn + tokensOut);
        }
      },
    });
    return result.toUIMessageStreamResponse();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[api/chat] gateway error:", message);
    // Phase 0 cost instrumentation: failed executions get a row too.
    await logRun({
      endpoint: "/api/chat",
      service: "chat",
      userId: reqUser?.id ?? null,
      tokensIn: 0,
      tokensOut: 0,
      status: "failed",
      inputSummary: { messageCount: messages.length, error: message.slice(0, 200) },
    });
    // Failed run consumed no tokens — release the reservation.
    if (reqUser?.id) {
      await settleTokenUsage(reqUser.id, CHAT_RESERVE_TOKENS, 0);
    }
    return NextResponse.json(
      { error: `Chat backend failed: ${message}. Check your AI gateway key and try again.` },
      { status: 502 },
    );
  }
}
