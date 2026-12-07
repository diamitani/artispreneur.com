import type { Env } from "../env";

/** Background-job request signing secret: AGENTS_SHARED_SECRET if set, else the ticket secret (one secret to manage). */
export function jobsSecret(env: Pick<Env, "AGENTS_SHARED_SECRET" | "AGENTS_TICKET_SECRET">): string {
  return env.AGENTS_SHARED_SECRET || env.AGENTS_TICKET_SECRET || "";
}
