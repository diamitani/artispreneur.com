/**
 * Which AI Gateway model the agent uses. Set AI_MODEL in Vercel to switch
 * every desk at once, e.g. "anthropic/claude-sonnet-4.5" or "openai/gpt-4.1".
 */
export const DEFAULT_AGENT_MODEL = "openai/gpt-4o-mini";

export function agentModelId(): string {
  return process.env.AI_MODEL?.trim() || DEFAULT_AGENT_MODEL;
}
