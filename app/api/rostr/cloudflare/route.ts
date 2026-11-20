import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRequestUser } from "@/lib/supabase/server";
import { dispatchCloudflareAgent, getCloudflareAgentStatus } from "@/lib/rostr/cloudflare";

export const dynamic = "force-dynamic";

const DispatchSchema = z.object({
  workspaceId: z.string().min(1).max(80).default("default-artist-os"),
  taskType: z.enum(["skill_run", "catalog_audit", "outreach_prep", "enterprise_rollup", "custom"]).default("skill_run"),
  goal: z.string().min(3).max(4000),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export async function GET() {
  const status = await getCloudflareAgentStatus();
  return NextResponse.json({ ok: true, ...status });
}

export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = DispatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid dispatch payload." }, { status: 422 });
  }

  const result = await dispatchCloudflareAgent({
    userId: user.id,
    workspaceId: parsed.data.workspaceId,
    taskType: parsed.data.taskType,
    goal: parsed.data.goal,
    payload: parsed.data.payload,
  });

  return NextResponse.json(result);
}
