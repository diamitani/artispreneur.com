/**
 * POST /api/agent-jobs/tools — the agent runtime's tool bridge.
 *
 * A background job's model asked for an app-side tool (create_file,
 * build_complete_epk, get_profile, …). The Worker signs the call (HMAC,
 * audience "app"); this route checks the signature and the allow-list,
 * rebuilds the artist's tool context from their user id, and runs the SAME
 * tool live chat runs. One short request per tool call, so Vercel's function
 * limit applies per tool, not per job.
 */
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { isBackgroundTool } from "@/lib/agent/background";
import type { ToolBridgeRequest, ToolBridgeResponse } from "@/lib/agent/job-contract";
import { readSignedJobRequest } from "@/lib/agent/job-auth-server";
import { backgroundToolContextFor, backgroundToolSet } from "../../chat/background-tools";

export const dynamic = "force-dynamic";
// Fluid compute: 300 s on Hobby and Pro. One tool call, not the whole job.
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  const signed = await readSignedJobRequest<ToolBridgeRequest>(req);
  if (!signed.ok) return signed.response;
  const b = signed.body;
  if (typeof b?.userId !== "string" || typeof b.toolName !== "string" || typeof b.jobId !== "string") {
    return NextResponse.json({ error: "userId, jobId and toolName are required" }, { status: 400 });
  }
  if (!isBackgroundTool(b.toolName)) {
    return NextResponse.json({ error: `${b.toolName} isn't available in background jobs. Suggest it to the artist as a next step instead.` }, { status: 403 });
  }
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Account data isn't available right now." }, { status: 503 });

  const sb = createServiceClient();
  const ctx = await backgroundToolContextFor(sb, b.userId, b.meta ?? {});
  const tool = backgroundToolSet(ctx)[b.toolName] as { execute?: (input: unknown, opts: unknown) => Promise<unknown> } | undefined;
  if (!tool?.execute) {
    return NextResponse.json({ error: `${b.toolName} isn't available for this account right now.` }, { status: 409 });
  }
  try {
    const output = await tool.execute(b.input ?? {}, { toolCallId: String(b.toolCallId ?? "bg"), messages: [] });
    console.log(JSON.stringify({ event: "agent_job_tool", jobId: b.jobId, tool: b.toolName }));
    return NextResponse.json({ ok: true, output } satisfies ToolBridgeResponse, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    // Input the tool rejects is the model's problem (no retry); anything else may be transient.
    const msg = err instanceof Error ? err.message : String(err);
    const invalid = /invalid|validation|expected/i.test(msg);
    console.error("[agent-jobs/tools]", b.toolName, msg);
    return NextResponse.json({ error: invalid ? `Invalid input for ${b.toolName}: ${msg.slice(0, 200)}` : "The tool failed." }, { status: invalid ? 422 : 500 });
  }
}
