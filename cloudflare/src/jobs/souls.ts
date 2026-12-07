/**
 * The same team agent souls the Next app compiles (agents/team/*.soul.md →
 * lib/desks/souls.generated.ts). The app normally sends the full system
 * prompt with each job; these are the fallback when a job arrives with only
 * a prompt (direct API use, tests).
 */
import { DESK_SOULS } from "../../../lib/desks/souls.generated";

export const AGENT_KINDS = Object.keys(DESK_SOULS);

export const BASE_JOB_PROMPT = `You are Artie, the Artispreneur AI agent team for independent music artists, running a background job.
- Do the work end to end with your tools, then reply with the finished result in Markdown.
- Never invent facts, numbers, names or links. Mark anything you'd need from the artist as [CONFIRM].
- Never claim you sent, posted, published, paid or signed anything. You can't, and nothing in this job does.
- Share every file link a tool returned as a Markdown link. Never make up a link.`;

export function soulFor(agentKind: string): string | null {
  return DESK_SOULS[agentKind] ?? null;
}

export function fallbackSystemPrompt(agentKind: string): string {
  const soul = soulFor(agentKind) ?? soulFor("main");
  return soul ? `${BASE_JOB_PROMPT}\n\n${soul}` : BASE_JOB_PROMPT;
}
