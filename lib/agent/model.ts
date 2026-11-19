import { assertBuiltinModel } from "../ai/gemini-policy";
/**
 * Which AI Gateway model the agent uses. Set AI_MODEL in Vercel to switch
 * every desk at once, e.g. "anthropic/claude-sonnet-4.5" or "openai/gpt-4.1".
 */
export const DEFAULT_AGENT_MODEL = "google/gemini-3.8-flash";
export const DEFAULT_LOCAL_MODEL = "claude-coder";

export function isLocalOllamaActive(): boolean {
  return (
    process.env.AI_PROVIDER?.trim().toLowerCase() === "ollama" ||
    (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL)
  );
}

export function agentModelId(): string {
  if (isLocalOllamaActive()) {
    return process.env.OLLAMA_MODEL?.trim() || DEFAULT_LOCAL_MODEL;
  }
  return assertBuiltinModel(process.env.AI_MODEL?.trim() || DEFAULT_AGENT_MODEL);
}
