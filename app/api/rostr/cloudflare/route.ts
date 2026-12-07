import { NextResponse } from "next/server";
import { getCloudflareAgentStatus } from "@/lib/rostr/cloudflare";

export const dynamic = "force-dynamic";

/**
 * Whether the one agents runtime is configured and answering. Read-only: this
 * route does not start work (long tasks start from Ask Artie).
 */
export async function GET() {
  const status = await getCloudflareAgentStatus();
  return NextResponse.json({ ok: true, ...status });
}
