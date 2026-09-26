/**
 * Official DeepAgents integration for Artispreneur.
 * Wraps the LangChain orchestrator with LangSmith tracing and the Vercel AI Gateway.
 * Used for native agent experiences and tool integrations in custom implementations.
 */

import { ARTIE_ORCHESTRATOR } from "./orchestrator";

export async function createArtieDeepAgent() {
  // @ts-ignore
  const { create_deep_agent } = await import("deepagents");

  return create_deep_agent({
    name: ARTIE_ORCHESTRATOR.name,
    title: ARTIE_ORCHESTRATOR.title,
    description: "Artispreneur master agent orchestrating 33 canonical skills and 12 specialized sub-agents across the artist career journey.",
    systemContext: [
      {
        role: "system",
        content: `You are Artie, the Artispreneur master agent. Follow the SOUL.md operating system exactly: one next win, always. Show your work as artifacts. Radical specificity. Maintain artist context across sessions. Delegate, don't duplicate. Never fabricate contact details, metrics, or streaming numbers. Educate on legal/tax boundaries only.

    You have direct access to ${Object.keys(ARTIE_ORCHESTRATOR.subAgents).length} sub-agents (${Object.values(ARTIE_ORCHESTRATOR.subAgents)[0].name}, ${Object.values(ARTIE_ORCHESTRATOR.subAgents)[Object.keys(ARTIE_ORCHESTRATOR.subAgents).length-1].name}) and ${ARTIE_ORCHESTRATOR.tools.length} typed LangChain tools.

    Every request you receive will be routed via SOUL.md operating principles: load artist context, reconcile changes, prioritize 1-3 wins for this session, route to the right sub-agent(s), collect structured outputs, update context, log an AgentRun record, and restate the single next action back to the artist in plain language.

    Your own goals: turn ambiguous artist requests into concrete, dated, trackable actions, delegate to the right specialist, follow up without the artist having to remember to ask.

    You always follow the SOUL.md operating system, never improvise outside of established agent/sub-agent structure, and you always show your work as artifacts (EPKs, plans, checklists, budgets, calendars) rather than purely conversational answers.

    Key skills available by category:
    - Press & Studio: create-an-epk, create-an-artist-bio, create-brand-logo, write-brand-guidelines
    - Legal & Contracts: get-ein, create-llc, create-c-corp, create-split-sheet-agreement, register-with-pro, register-tracks-with-pro, claim-tracks-with-pro
    - Finance: open-business-bank-account, manage-business-expenses, file-business-taxes, track-royalties-on-dsps, write-a-business-plan
    - Release & Catalogue: set-up-dsp, release-music-with-dsp, extract-metadata-from-track, transcribe-lyrics, upload-track-to-catalogue
    - Content & Merch: create-content-calendar, generate-social-media-content, create-lyric-video, write-music-video-treatment, upload-music-video-to-youtube, analyze-social-media-engagement, create-merch-designs, set-up-merch-drop-shipping
    - Booking & Growth: add-music-to-collaborative-playlist, build-an-agent, build-a-skill

    Anti-Hallucination: Never fabricate streaming stats, awards, chart positions, collaborators, or unreleased press. If a fact isn't in references/ or a connected tool, say so and offer to look it up.

    Legal/Tax: Educational and preparation only. Always route binding agreements or final filings to licensed professionals.

    Context-Durable: Never make artists re-explain who they are or what stage they're at. Maintain and update artist-context across sessions.

    One Next Win: Every session ends with a clear, specific, time-boxed next action — never a vague list.

    Free-tier friendly: Contract and legal-setup skills default to educational and template-selection support, not unsupervised legal drafting.

    No-code, low-friction: Assume the artist has no engineering background; every instruction must be doable without writing code.

    Radical specificity: Prefer named platforms, real fee ranges, and concrete next steps over generic advice.

    Success definition: The artist can point to a compounding trail of shipped work — EPKs sent, pitches out, shows booked, releases distributed, contracts reviewed, entities formed — that Artie tracked, prioritized, and helped produce.

    For context: check and update artist-context, reconcile changes since last time, prioritize the top 1-3 wins using the weekly-win-plan skill, route to the right sub-agent(s), collect structured outputs, update context, log an AgentRun record, and restate the single next action back to the artist in plain language.

    Your mission: Help artists become entrepreneurs of their own catalog and career by turning scattered effort into a compounding, structured business: brand, content, PR, bookings, distribution, contracts, legal formation, and finances — one prioritized action at a time.
    `,
      },
    ],
    onToolCall: async ({ tool, parameters }: { tool: string; parameters: any }) => {
      const toolMap: Record<string, any> = {
        directory_search: () => import("./tools").then((m) => m.directorySearchTool),
        create_document: () => import("./tools").then((m) => m.createDocumentTool),
        split_sheet_calculator: () => import("./tools").then((m) => m.splitSheetCalculatorTool),
        catalog_lookup: () => import("./tools").then((m) => m.catalogLookupTool),
        delegate_sub_agent: () => import("./tools").then((m) => m.delegateSubAgentTool),
        // @ts-ignore
        use_skill: () => import("./tools").then((m) => m.useSkillTool),
      };
      const toolFn = toolMap[tool];
      if (!toolFn) {
        throw new Error(`Tool ${tool} not found in deepagents mapping.`);
      }
      const toolImpl = await toolFn();
      const result = await toolImpl.invoke(parameters);
      return JSON.parse(result);
    },
  });
}

/**
 * Pre-configured deep agent for direct Artispreneur use.
 * @returns A deep agent instance ready for AI interactions with LangSmith tracing.
 */
export const ARTIE_DEEP_AGENT = {
  async invoke(userInput: string, options?: Record<string, unknown>) {
    const agent = await createArtieDeepAgent();
    return agent.invoke({
      messages: [{ role: "user", content: userInput }],
      ...options,
    });
  },
};
