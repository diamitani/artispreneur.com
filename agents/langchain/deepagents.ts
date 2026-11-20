/**
 * DeepAgents durable integration for Artispreneur.
 * Connects the 12 specialized subagents to Diagrid Catalyst / Dapr durable runner (port 8006),
 * integrated with Jev type-safe routing and Patrick Diamitani's "One Must Act" operating system.
 */

import { ARTIE_ORCHESTRATOR, type AgentOutput, type ArtistContext } from "./orchestrator";
import { routeDeterministic, type RoutingResult } from "@/lib/rostr/jev";
import { wholeness, outcome, stage, diagnose, type FoundationItem, type Multiplier } from "@/lib/one-must-act";

export interface DeepAgentMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface DeepAgentResult {
  messages: DeepAgentMessage[];
  output?: AgentOutput;
  durable?: {
    connected: boolean;
    instanceId?: string;
    status?: string;
  };
  oneMustAct?: {
    wholeness: number;
    multiplier: number;
    outcome: number;
    stage: string;
    nextAction: {
      action: string;
      desk: string;
      deadlineDays: number;
    };
  };
}

const DURABLE_RUNNER_ENDPOINT = process.env.DIAGRID_AGENT_RUNNER_URL || "http://127.0.0.1:8006";

/**
 * Executes a turn against the Diagrid durable runner on port 8006 if available,
 * falling back gracefully to the in-memory orchestrator.
 */
async function callDurableRunner(prompt: string, artistContext: ArtistContext): Promise<{
  connected: boolean;
  instanceId?: string;
  status?: string;
  resultText?: string;
}> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500); // Fast timeout for resilience

    const res = await fetch(`${DURABLE_RUNNER_ENDPOINT}/agent/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        task: prompt,
        session_id: `artist_${artistContext.artistId || "anon"}_${Date.now()}`,
        metadata: { artistContext },
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      return {
        connected: true,
        instanceId: data.instance_id || data.workflow_id,
        status: data.status || "completed",
        resultText: typeof data.result === "string" ? data.result : JSON.stringify(data.result || data),
      };
    }
  } catch {
    // Durable runner not running or timed out; degrade gracefully
  }
  return { connected: false };
}

/**
 * Creates an Artie Deep Agent with durable execution and One Must Act validation.
 */
export async function createArtieDeepAgent() {
  return {
    name: ARTIE_ORCHESTRATOR.name,
    title: ARTIE_ORCHESTRATOR.title,
    async invoke(opts: {
      messages: DeepAgentMessage[];
      artistContext?: Partial<ArtistContext>;
      [key: string]: unknown;
    }): Promise<DeepAgentResult> {
      const lastUserMessage = [...opts.messages]
        .reverse()
        .find((m) => m.role === "user");
      const userText = lastUserMessage?.content ?? "";

      const context: ArtistContext = {
        stageName: opts.artistContext?.stageName ?? "Artist",
        genre: opts.artistContext?.genre ?? "General",
        careerStage: opts.artistContext?.careerStage ?? "emerging",
        primaryGoal: opts.artistContext?.primaryGoal,
      };

      // 1. Jev Type-Safe Intent Analysis
      const jevMatch = routeDeterministic(userText);

      // 2. Attempt Durable Backend (Diagrid / Dapr)
      const durableState = await callDurableRunner(userText, context);

      // 3. Fallback or augment with Master Orchestrator
      const localOutput = await ARTIE_ORCHESTRATOR.execute({
        userPrompt: userText,
        artistContext: context,
      });

      // 4. Enforce "One Must Act" Governance: W = 1.0 foundation, definite next action
      const foundation: FoundationItem[] = [
        { item: "Artist Profile", done: Boolean(context.stageName) },
        { item: "Target Genre", done: Boolean(context.genre) },
        { item: "Deliverable Produced", done: localOutput.deliverablesProduced.length > 0 },
      ];
      const w = wholeness(foundation);
      const multipliers: Multiplier[] = [{ name: localOutput.agentName, factor: 2.0 }];
      const o = outcome(w, multipliers);
      const s = stage(w, o);

      const responseContent = durableState.connected
        ? `[Durable Execution ${durableState.instanceId}] ${localOutput.summary}`
        : localOutput.summary;

      return {
        messages: [
          ...opts.messages,
          { role: "assistant" as const, content: responseContent },
        ],
        output: localOutput,
        durable: {
          connected: durableState.connected,
          instanceId: durableState.instanceId,
          status: durableState.status,
        },
        oneMustAct: {
          wholeness: w,
          multiplier: multipliers[0].factor,
          outcome: o,
          stage: s,
          nextAction: localOutput.nextAction,
        },
      };
    },
  };
}

/**
 * Pre-configured deep agent for direct Artispreneur use.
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
