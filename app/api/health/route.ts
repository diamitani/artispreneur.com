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
      rostr: Boolean(process.env.ROSTR_API_URL && process.env.ROSTR_API_KEY),
      supabase: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
      integrations: Boolean(process.env.COMPOSIO_API_KEY),
      videoRender: Boolean(process.env.HEYGEN_API_KEY || process.env.HYPERFRAMES_API_KEY),
    },
  });
}
