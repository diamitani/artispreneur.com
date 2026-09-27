/**
 * DeepAgents stub for Artispreneur.
 *
 * The original file imported a phantom "deepagents" package that was never
 * installed, blocking `next build`. This stub preserves the public API
 * (`createArtieDeepAgent`, `ARTIE_DEEP_AGENT`) used by orchestrator.ts so
 * no downstream import breaks.
 *
 * When the real DeepAgents SDK ships, install it and replace this stub.
 */

import { ARTIE_ORCHESTRATOR } from "./orchestrator";

interface DeepAgentMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface DeepAgentResult {
  messages: DeepAgentMessage[];
}

/**
 * Stub: returns an object shaped like a deep-agent instance that delegates
 * to the existing `executeArtieTurn` orchestrator.
 */
export async function createArtieDeepAgent() {
  return {
    name: ARTIE_ORCHESTRATOR.name,
    title: ARTIE_ORCHESTRATOR.title,
    async invoke(opts: {
      messages: DeepAgentMessage[];
      [key: string]: unknown;
    }): Promise<DeepAgentResult> {
      const lastUserMessage = [...opts.messages]
        .reverse()
        .find((m) => m.role === "user");
      const userText = lastUserMessage?.content ?? "";

      const output = await ARTIE_ORCHESTRATOR.execute({
        userPrompt: userText,
        artistContext: {
          stageName: "Artist",
          genre: "General",
          careerStage: "emerging",
        },
      });

      return {
        messages: [
          ...opts.messages,
          { role: "assistant" as const, content: output.summary },
        ],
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
