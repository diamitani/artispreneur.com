import { NextResponse } from "next/server";

/**
 * GET /api/health
 * Reports which optional backends are configured. All checks are
 * env-presence booleans — no credentials are ever echoed.
 */
export async function GET() {
  return NextResponse.json({
    ok: true,
    checks: {
      aiGateway: Boolean(process.env.AI_GATEWAY_API_KEY),
      rostr: Boolean(process.env.ROSTR_API_URL && process.env.ROSTR_API_KEY),
      supabase: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
      integrations: Boolean(process.env.COMPOSIO_API_KEY),
      videoRender: Boolean(process.env.HEYGEN_API_KEY || process.env.HYPERFRAMES_API_KEY),
    },
  });
}
