import type { ArtispreneurAgent } from "./agent";
import type { JobAgent } from "./jobs/job-agent";

/**
 * Every binding, var and secret the Worker reads. Declared once on the global
 * Cloudflare.Env so the Agents SDK's Workflow base class sees the same shape.
 */
declare global {
  namespace Cloudflare {
    interface Env {
      /** One Durable Object per (agent, artist): ticketed draft runs. */
      ARTISPRENEUR_AGENT: DurableObjectNamespace<ArtispreneurAgent>;
      /** One Durable Object per artist: durable background jobs (src/jobs). */
      JobAgent: DurableObjectNamespace<JobAgent>;
      /** One Workflow instance per background job. */
      AGENT_JOB_WORKFLOW: Workflow;
      AGENT_EVENTS?: AnalyticsEngineDataset;
      /** Plain vars (wrangler.jsonc). */
      CF_ACCOUNT_ID: string;
      AI_GATEWAY_ID: string;
      DEFAULT_MODEL: string;
      /** "vercel" = Vercel AI Gateway; "ollama" = your own OpenAI-compatible endpoint (MODEL_BASE_URL + MODEL_API_KEY); anything else = Cloudflare AI Gateway (src/core/model.ts). */
      MODEL_PROVIDER?: string;
      /** Optional OpenAI-compatible base for the Vercel provider (default https://ai-gateway.vercel.sh/v1). */
      MODEL_BASE_URL?: string;
      /** Background jobs: where the Worker may call the app back (comma-separated https origins). */
      ALLOWED_APP_ORIGINS?: string;
      /** Background jobs: default and hard cap on model steps and output tokens. */
      MAX_STEPS?: string;
      MAX_OUTPUT_TOKENS?: string;
      /** Secrets (wrangler secret put). */
      /** Vercel AI Gateway API key (MODEL_PROVIDER=vercel). */
      AI_GATEWAY_API_KEY?: string;
      /** Bearer token for MODEL_PROVIDER=ollama (checked by your endpoint's HTTPS proxy). */
      MODEL_API_KEY?: string;
      /** House pool (free-plan runs): your own OpenAI-compatible endpoint, e.g. Ollama on a VM. https, ending in /v1. */
      HOUSE_MODEL_BASE_URL?: string;
      /** House pool model name, e.g. "gpt-oss:120b-cloud". */
      HOUSE_MODEL?: string;
  /** "off" turns the house model's long thinking off (gateway reasoning.enabled=false). */
  HOUSE_MODEL_REASONING?: string;
  /** "off" turns the main model's long thinking off. */
  MODEL_REASONING?: string;
  /** "true" pins every run and job to DEFAULT_MODEL. */
  PIN_DEFAULT_MODEL?: string;
      /** Secret: bearer token the house endpoint's proxy checks. */
      HOUSE_MODEL_API_KEY?: string;
      /** Cloudflare AI Gateway token (MODEL_PROVIDER=cloudflare). */
      CF_AIG_TOKEN?: string;
      /** HMAC secret shared with the Artispreneur app. Signs entitlement tickets and, unless AGENTS_SHARED_SECRET is set, background-job requests. */
      AGENTS_TICKET_SECRET: string;
      /** Optional separate secret for background-job request signing (app: CF_AGENTS_SECRET). */
      AGENTS_SHARED_SECRET?: string;
      /** Optional: point at a local mock gateway in tests. Never set in production. */
      AI_GATEWAY_BASE_URL?: string;
    }
  }
}

export type Env = Cloudflare.Env;
