/**
 * Central environment validation (Phase 1 — Operational Excellence).
 *
 * WAF principle: a system should fail fast with a clear message when its
 * configuration is wrong, instead of failing obscurely at 2am. This module
 * validates every env var the backend reads, ONCE, at server boot
 * (see instrumentation.ts). It reports presence only — never values.
 *
 * Important: validation NEVER disables a feature by itself. The existing
 * per-feature fail-safe pattern stays (getStripe() returns null, budget
 * checks fail open, etc.); this module just makes the boot log honest so a
 * missing key is a five-second diagnosis instead of a mystery.
 */
import { z } from "zod";

const EnvSchema = z.object({
  // Supabase (Postgres + Auth)
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  // Stripe billing & Connect V2
  STRIPE_SECRET_KEY: z.string().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
  STRIPE_CONNECT_WEBHOOK_SECRET: z.string().min(1).optional(),
  STRIPE_THIN_WEBHOOK_SECRET: z.string().min(1).optional(),
  STRIPE_SUBSCRIPTION_PRICE_ID: z.string().min(1).optional(),
  // AI inference
  AI_GATEWAY_API_KEY: z.string().min(1).optional(),
  // Free pool (the free plan never touches the gateway): a Gemini AI Studio
  // key and/or an OpenRouter key restricted to :free models. Either suffices.
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1).optional(),
  GEMINI_API_KEY: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  // BYOK storage encryption (64 hex chars) + optional Jev routing hints.
  BYOK_ENCRYPTION_KEY: z.string().min(1).optional(),
  JEV_ENABLED: z.string().optional(),
  CRON_SECRET: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.string().min(1).optional(),
  // In-app skill execution (Rostr v2 harness)
  ARTISPRENEUR_HARNESS_ENABLED: z.string().optional(),
  // Transactional email (Phase 3)
  RESEND_API_KEY: z.string().min(1).optional(),
  // Integrations (Composio)
  COMPOSIO_API_KEY: z.string().min(1).optional(),
  // Video rendering (HyperFrames cloud)
  HEYGEN_API_KEY: z.string().min(1).optional(),
  // Observability
  SENTRY_DSN: z.string().url().optional(),
  // Langfuse v4 LLM observability (optional; off when keys are absent)
  LANGFUSE_PUBLIC_KEY: z.string().min(1).optional(),
  LANGFUSE_SECRET_KEY: z.string().min(1).optional(),
  LANGFUSE_BASE_URL: z.string().url().optional(),
  // Product analytics
  NEXT_PUBLIC_POSTHOG_KEY: z.string().min(1).optional(),
  // Sprint 2026-10-23 additions. All optional: every feature below
  // fails graceful (honest "not configured" state) when its vars are
  // absent; these entries exist so the boot log tells the truth.
  // Pricing ladder 2026-10-28: Stripe price ids for the monthly
  // All-Access and Pro plans, plus the planned per-release product.
  // The retired annual All-Access price id is intentionally NOT read.
  STRIPE_PRICE_ALL_ACCESS_MONTHLY: z.string().min(1).optional(),
  STRIPE_PRICE_PRO_MONTHLY: z.string().min(1).optional(),
  STRIPE_PRICE_PER_RELEASE: z.string().min(1).optional(),
  // WS10 contract sender (self-hosted DocuSeal): API base + token,
  // webhook secret, and one provider template id per template slug.
  ESIGN_BASE_URL: z.string().url().optional(),
  ESIGN_API_TOKEN: z.string().min(1).optional(),
  ESIGN_WEBHOOK_SECRET: z.string().min(1).optional(),
  ESIGN_TEMPLATE_SPLIT_SHEET: z.string().min(1).optional(),
  ESIGN_TEMPLATE_PRODUCER_AGREEMENT: z.string().min(1).optional(),
  ESIGN_TEMPLATE_WORK_FOR_HIRE: z.string().min(1).optional(),
  // WS9 Label OS: The MLC Public Search API (the one true read API).
  MLC_API_BASE_URL: z.string().url().optional(),
  MLC_API_KEY: z.string().min(1).optional(),
  MLC_API_TOKEN: z.string().min(1).optional(),
  // WS8 content ads: dormant until Patrick provides the ids.
  NEXT_PUBLIC_ADSENSE_CLIENT_ID: z.string().min(1).optional(),
  NEXT_PUBLIC_NEWSLETTER_SPONSOR_ID: z.string().min(1).optional(),
  NEXT_PUBLIC_TICKET_AFFILIATE_ID: z.string().min(1).optional(),
  // Durable background jobs on the one agents runtime (cloudflare/, src/jobs). URL and secret default to
  // CF_AGENTS_WORKER_URL / AGENTS_TICKET_SECRET (lib/agent/runtime-config.ts); these are optional overrides.
  LONG_RUN_BACKEND: z.string().optional(),
  CF_AGENTS_URL: z.string().url().optional(),
  CF_AGENTS_SECRET: z.string().min(32).optional(),
  // The agents Worker (cloudflare/, "artispreneur-agents"): the one draft agent and background jobs.
  CF_AGENTS_WORKER_ENABLED: z.string().optional(),
  CF_AGENTS_WORKER_URL: z.string().url().optional(),
  CF_AGENTS_WORKER_AGENTS: z.string().optional(),
  AGENTS_TICKET_SECRET: z.string().min(32).optional(),
});

export type AppEnv = z.infer<typeof EnvSchema>;

export interface EnvReport {
  valid: boolean;
  /** Feature → configured? Presence only, never values. */
  features: Record<string, boolean>;
  warnings: string[];
}

const FEATURE_MAP: Array<{ feature: string; vars: Array<keyof AppEnv> }> = [
  { feature: "supabase", vars: ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"] },
  { feature: "stripe", vars: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"] },
  { feature: "ai_gateway", vars: ["AI_GATEWAY_API_KEY"] },
  { feature: "free_pool", vars: ["OPENROUTER_API_KEY"] },
  { feature: "byok", vars: ["BYOK_ENCRYPTION_KEY"] },
  { feature: "harness", vars: ["ARTISPRENEUR_HARNESS_ENABLED"] },
  { feature: "background_jobs", vars: ["LONG_RUN_BACKEND", "CF_AGENTS_WORKER_URL", "AGENTS_TICKET_SECRET"] },
  { feature: "cf_agents_worker", vars: ["CF_AGENTS_WORKER_ENABLED", "CF_AGENTS_WORKER_URL", "AGENTS_TICKET_SECRET"] },
  { feature: "email", vars: ["RESEND_API_KEY"] },
  { feature: "integrations", vars: ["COMPOSIO_API_KEY"] },
  { feature: "video_render", vars: ["HEYGEN_API_KEY"] },
  { feature: "sentry", vars: ["SENTRY_DSN"] },
  { feature: "langfuse", vars: ["LANGFUSE_PUBLIC_KEY", "LANGFUSE_SECRET_KEY"] },
  { feature: "analytics", vars: ["NEXT_PUBLIC_POSTHOG_KEY"] },
  { feature: "esign", vars: ["ESIGN_BASE_URL", "ESIGN_API_TOKEN", "ESIGN_WEBHOOK_SECRET"] },
  { feature: "mlc_lookup", vars: ["MLC_API_BASE_URL", "MLC_API_KEY"] },
  { feature: "all_access_monthly_price", vars: ["STRIPE_PRICE_ALL_ACCESS_MONTHLY"] },
  { feature: "pro_monthly_price", vars: ["STRIPE_PRICE_PRO_MONTHLY"] },
];

/**
 * Validate process.env against the schema. Safe to call repeatedly;
 * logs the boot summary once.
 */
let bootLogged = false;

export function validateEnv(): EnvReport {
  const parsed = EnvSchema.safeParse(process.env);
  const warnings: string[] = [];
  const features: Record<string, boolean> = {};

  if (!parsed.success) {
    warnings.push(
      `env shape invalid: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}`,
    );
  }

  const env = (parsed.success ? parsed.data : {}) as Partial<AppEnv>;
  for (const { feature, vars } of FEATURE_MAP) {
    const configured = vars.every((v) => {
      const val = env[v];
      return typeof val === "string" && val.length > 0;
    });
    features[feature] = configured;
    if (!configured) {
      warnings.push(
        `[env] ${feature} not fully configured — related features run degraded (see per-feature fail-safe behavior).`,
      );
    }
  }

  if (!bootLogged) {
    bootLogged = true;
    const summary = Object.entries(features)
      .map(([f, ok]) => `${f}=${ok ? "on" : "off"}`)
      .join(" ");
    console.log(`[env] boot: ${summary}`);
    for (const w of warnings) console.warn(w);
  }

  return { valid: parsed.success, features, warnings };
}
