import type { ArtispreneurAgent } from "./agent";

export interface Env {
  ARTISPRENEUR_AGENT: DurableObjectNamespace<ArtispreneurAgent>;
  AGENT_EVENTS?: AnalyticsEngineDataset;
  /** Plain vars (wrangler.jsonc). */
  CF_ACCOUNT_ID: string;
  AI_GATEWAY_ID: string;
  DEFAULT_MODEL: string;
  /** Secrets (wrangler secret put). */
  CF_AIG_TOKEN: string;
  AGENTS_TICKET_SECRET: string;
  /** Optional: point at a local mock gateway in tests. Never set in production. */
  AI_GATEWAY_BASE_URL?: string;
}
