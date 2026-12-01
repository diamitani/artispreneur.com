import type { ArtispreneurAgent } from "./agent";

export interface Env {
  ARTISPRENEUR_AGENT: DurableObjectNamespace<ArtispreneurAgent>;
  AGENT_EVENTS?: AnalyticsEngineDataset;
  /** Plain vars (wrangler.jsonc). */
  CF_ACCOUNT_ID: string;
  AI_GATEWAY_ID: string;
  DEFAULT_MODEL: string;
  /** "vercel" = Vercel AI Gateway; anything else = Cloudflare AI Gateway (src/core/model.ts). */
  MODEL_PROVIDER?: string;
  /** Optional OpenAI-compatible base for the Vercel provider (default https://ai-gateway.vercel.sh/v1). */
  MODEL_BASE_URL?: string;
  /** Secrets (wrangler secret put). */
  /** Vercel AI Gateway API key (MODEL_PROVIDER=vercel). */
  AI_GATEWAY_API_KEY?: string;
  /** Cloudflare AI Gateway token (MODEL_PROVIDER=cloudflare). */
  CF_AIG_TOKEN?: string;
  AGENTS_TICKET_SECRET: string;
  /** Optional: point at a local mock gateway in tests. Never set in production. */
  AI_GATEWAY_BASE_URL?: string;
}
