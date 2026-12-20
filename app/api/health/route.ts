import { NextResponse } from "next/server";
import { GEMINI_FREE_MODELS } from "@/lib/model-router";
import { cfAgentsWorkerConfig } from "@/lib/agents/cf-agents-worker";
import { agentsRuntimeSecret, agentsRuntimeUrl } from "@/lib/agent/runtime-config";
import { automationStatus } from "@/lib/automation/providers";

/**
 * GET /api/health
 * Reports which optional backends are configured. All checks are
 * env-presence booleans — no credentials are ever echoed.
 */
function supabaseProjectRef(): string | null {
  // The project ref is the public subdomain of SUPABASE_URL (not a secret);
  // it lets you confirm SQL was run in the same project the site uses.
  try {
    return new URL(process.env.SUPABASE_URL ?? "").hostname.split(".")[0] || null;
  } catch {
    return null;
  }
}

/** "live" | "test" from the key prefix only; the key itself is never echoed. */
function stripeMode(): "live" | "test" | null {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  if (/^(sk|rk)_live_/.test(key)) return "live";
  if (/^(sk|rk)_test_/.test(key)) return "test";
  return null;
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabaseProject: supabaseProjectRef(),
    checks: {
      aiGateway: Boolean(process.env.AI_GATEWAY_API_KEY),
      openRouterSite: !process.env.AI_GATEWAY_API_KEY && Boolean(process.env.OPENROUTER_API_KEY),
      freePool: Boolean(
        process.env.OPENROUTER_API_KEY,
      ),
      geminiFree: GEMINI_FREE_MODELS.length > 0,
      openRouterFree: Boolean(process.env.OPENROUTER_API_KEY),
      byok: /^[a-f0-9]{64}$/i.test(process.env.BYOK_ENCRYPTION_KEY ?? ""),
      resend: Boolean(process.env.RESEND_API_KEY),
      cron: Boolean(process.env.CRON_SECRET),
      harness: process.env.ARTISPRENEUR_HARNESS_ENABLED === "true",
      supabase: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
      integrations: Boolean(process.env.COMPOSIO_API_KEY),
      // Core agent web_search (lib/agent/web-search.ts): Exa is tried first
      // when its key is set; without it the chain falls back to keyless engines.
      exaSearch: Boolean(process.env.EXA_AI_API_KEY?.trim() || process.env.EXA_API_KEY?.trim()),
      videoRender: Boolean(
        process.env.HEYGEN_API_KEY ||
        process.env.HYPERFRAMES_API_KEY ||
        (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) // open render queue
      ),
      stripe: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),
      stripeMode: stripeMode(),
      stripeLadderPrices: Boolean(process.env.STRIPE_PRICE_ALL_ACCESS_MONTHLY && process.env.STRIPE_PRICE_PRO_MONTHLY),
      durableRuntime: process.env.LONG_RUN_BACKEND?.trim() === "cloudflare" && Boolean(agentsRuntimeUrl() && agentsRuntimeSecret()),
      cfAgentsWorker: cfAgentsWorkerConfig() !== null,
      mlcLookup: Boolean(process.env.MLC_API_BASE_URL && (process.env.MLC_API_KEY || process.env.MLC_API_TOKEN)),
      publicRegistryLookup: true,
    },
    // Page readers and connectors (lib/automation/providers.ts): booleans only.
    automation: Object.fromEntries(automationStatus(process.env).map((p) => [p.id, p.configured])),
  });
}
