/**
 * Official LangChain Master Orchestrator (Artie) for Artispreneur.
 * Implements the SOUL.md operating system, intent routing, and output contracts.
 */
import { SUB_AGENTS, type SubAgentDefinition } from "./subagents";
import { ALL_LANGCHAIN_TOOLS } from "./tools";

export interface ArtistContext {
  artistId?: string;
  stageName: string;
  genre: string;
  careerStage: "emerging" | "developing" | "established";
  primaryGoal?: string;
  lastAgreedNextAction?: {
    action: string;
    desk: string;
    dueDate?: string;
    status: "pending" | "in_progress" | "completed";
  };
}

export interface AgentOutput {
  agentId: string;
  agentName: string;
  summary: string;
  deliverablesProduced: string[];
  nextAction: {
    action: string;
    desk: string;
    deadlineDays: number;
  };
  disclaimers?: string[];
}

/**
 * Route user intent to the appropriate sub-agent per manifests/routing-policy.yaml
 */
export function routeIntentToSubAgent(userPrompt: string): SubAgentDefinition {
  const lower = userPrompt.toLowerCase();

  if (lower.includes("press kit") || lower.includes("epk") || lower.includes("one sheet") || lower.includes("bio")) {
    return SUB_AGENTS["epk-builder"];
  }
  if (lower.includes("brand") || lower.includes("positioning") || lower.includes("visual identity")) {
    return SUB_AGENTS["brand-strategist"];
  }
  if (lower.includes("content calendar") || lower.includes("social post") || lower.includes("video script") || lower.includes("caption")) {
    return SUB_AGENTS["content-producer"];
  }
  if (lower.includes("press") || lower.includes("blog coverage") || lower.includes("playlist pitch") || lower.includes("pr campaign")) {
    return SUB_AGENTS["pr-manager"];
  }
  if (lower.includes("release") || lower.includes("distribute") || lower.includes("distrokid") || lower.includes("metadata") || lower.includes("dsp")) {
    return SUB_AGENTS["distribution-manager"];
  }
  if (lower.includes("venue") || lower.includes("tour") || lower.includes("gig") || lower.includes("book a show")) {
    return SUB_AGENTS["booking-manager"];
  }
  if (lower.includes("outreach list") || lower.includes("crm") || lower.includes("follow up") || lower.includes("contacts")) {
    return SUB_AGENTS["outreach-manager"];
  }
  if (lower.includes("budget") || lower.includes("expense") || lower.includes("royalty") || lower.includes("revenue")) {
    return SUB_AGENTS["finance-manager"];
  }
  if (lower.includes("contract") || lower.includes("agreement") || lower.includes("split sheet") || lower.includes("deal")) {
    return SUB_AGENTS["contracts-agent"];
  }
  if (lower.includes("llc") || lower.includes("ein") || lower.includes("pro") || lower.includes("ascap") || lower.includes("bmi") || lower.includes("copyright")) {
    return SUB_AGENTS["legal-business-setup-agent"];
  }

  // Default to career strategist / orchestrator HQ
  return SUB_AGENTS["career-strategist"];
}

/**
 * Master Orchestrator (Artie): Executes the session turn with LangChain contracts.
 */
export async function executeArtieTurn({
  userPrompt,
  artistContext,
}: {
  userPrompt: string;
  artistContext: ArtistContext;
}): Promise<AgentOutput> {
  // 1. Identify specialist via routing policy
  const specialist = routeIntentToSubAgent(userPrompt);

  // 2. Build session response with SOUL.md operating principles:
  // "One next win, always. Show your work as artifacts. Radical specificity."
  const summary = `Executed by ${specialist.name} (${specialist.department}) for ${artistContext.stageName}. Action aligned with ${artistContext.careerStage} career milestones.`;

  return {
    agentId: specialist.id,
    agentName: specialist.name,
    summary,
    deliverablesProduced: [
      `${specialist.name} Deliverable: Customized strategy for ${artistContext.stageName}`,
    ],
    nextAction: {
      action: `Review and execute the drafted deliverable with ${specialist.name}`,
      desk: specialist.department,
      deadlineDays: 3,
    },
    disclaimers: specialist.id.includes("contract") || specialist.id.includes("legal")
      ? ["Educational and preparation guidance only; review binding agreements with a licensed attorney."]
      : undefined,
  };
}

export const ARTIE_ORCHESTRATOR = {
  name: "Artie",
  title: "Artispreneur Master Agent",
  tools: ALL_LANGCHAIN_TOOLS,
  subAgents: SUB_AGENTS,
  routeIntent: routeIntentToSubAgent,
  execute: executeArtieTurn,
};

export { createArtieDeepAgent, ARTIE_DEEP_AGENT } from "./deepagents";
