import { NextResponse } from "next/server";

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

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabaseProject: supabaseProjectRef(),
    checks: {
      aiGateway: Boolean(process.env.AI_GATEWAY_API_KEY),
      freePool: Boolean(
        process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY || process.env.OPENROUTER_API_KEY,
      ),
      geminiFree: Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY),
      openRouterFree: Boolean(process.env.OPENROUTER_API_KEY),
      byok: /^[a-f0-9]{64}$/i.test(process.env.BYOK_ENCRYPTION_KEY ?? ""),
      resend: Boolean(process.env.RESEND_API_KEY),
      cron: Boolean(process.env.CRON_SECRET),
      harness: process.env.ARTISPRENEUR_HARNESS_ENABLED === "true",
      supabase: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
      integrations: Boolean(process.env.COMPOSIO_API_KEY),
      videoRender: Boolean(process.env.HEYGEN_API_KEY || process.env.HYPERFRAMES_API_KEY),
    },
  });
}
