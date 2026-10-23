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
  { feature: "free_pool", vars: ["GOOGLE_GENERATIVE_AI_API_KEY"] },
  { feature: "byok", vars: ["BYOK_ENCRYPTION_KEY"] },
  { feature: "harness", vars: ["ARTISPRENEUR_HARNESS_ENABLED"] },
  { feature: "email", vars: ["RESEND_API_KEY"] },
  { feature: "integrations", vars: ["COMPOSIO_API_KEY"] },
  { feature: "video_render", vars: ["HEYGEN_API_KEY"] },
  { feature: "sentry", vars: ["SENTRY_DSN"] },
  { feature: "langfuse", vars: ["LANGFUSE_PUBLIC_KEY", "LANGFUSE_SECRET_KEY"] },
  { feature: "analytics", vars: ["NEXT_PUBLIC_POSTHOG_KEY"] },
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
