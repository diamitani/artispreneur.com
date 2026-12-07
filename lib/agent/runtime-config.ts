/**
 * One agents runtime, one URL, one secret.
 *
 * Both the ticketed draft runs (lib/agents/cf-agents-worker.ts) and the durable
 * background jobs (lib/agent/long-run.ts, /api/agent-jobs/*) talk to the same
 * Cloudflare Worker (cloudflare/, "artispreneur-agents"). So the job settings
 * default to the Worker settings:
 *
 *   URL    CF_AGENTS_URL     else CF_AGENTS_WORKER_URL
 *   secret CF_AGENTS_SECRET  else AGENTS_TICKET_SECRET
 *
 * CF_AGENTS_URL / CF_AGENTS_SECRET stay as optional overrides (the Worker's
 * AGENTS_SHARED_SECRET), so an environment that still points at the retired
 * artispreneur-agent-runtime Worker keeps working until it is switched.
 */
type Env = Record<string, string | undefined>;

export function agentsRuntimeUrl(env: Env = process.env): string | undefined {
  return env.CF_AGENTS_URL?.trim() || env.CF_AGENTS_WORKER_URL?.trim() || undefined;
}

export function agentsRuntimeSecret(env: Env = process.env): string | undefined {
  return env.CF_AGENTS_SECRET?.trim() || env.AGENTS_TICKET_SECRET?.trim() || undefined;
}
