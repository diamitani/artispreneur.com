import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import type { RoadmapTask } from "@/lib/agent/soul-builder";

export const runtime = "nodejs";
const MAX_BYTES = 250_000;
const STATUSES = new Set(["todo", "in_progress", "review", "completed"]);
function validTasks(v: unknown): v is RoadmapTask[] {
  return Array.isArray(v) && v.length <= 300 && v.every((t) => t && typeof t === "object" &&
    typeof t.id === "string" && t.id.length <= 120 && typeof t.title === "string" &&
    t.title.length <= 300 && typeof t.description === "string" &&
    STATUSES.has(t.status));
}
async function auth() {
  if (!isSupabaseConfigured()) return { error: NextResponse.json({ error: "Storage not configured" }, { status: 503 }) };
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required" }, { status: 401 }) };
  return { user };
}
export async function GET() {
  const a = await auth();
  if ("error" in a) return a.error;
  const { data, error } = await createServiceClient().from("project_workspaces")
    .select("tasks,agent_setup,revision").eq("user_id", a.user.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load projects; apply migration 014." }, { status: 503 });
  return NextResponse.json({ userId: a.user.id, workspace: data ?? { tasks: [], agent_setup: null, revision: 0 } });
}
export async function PUT(req: NextRequest) {
  const a = await auth();
  if ("error" in a) return a.error;
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return NextResponse.json({ error: "Workspace exceeds storage limit" }, { status: 413 });
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const revision = body.revision;
  if (!validTasks(body.tasks) || !Number.isInteger(revision) || (revision as number) < 0 ||
      (body.agentSetup !== null && (typeof body.agentSetup !== "object" || Array.isArray(body.agentSetup)))) {
    return NextResponse.json({ error: "Invalid workspace" }, { status: 422 });
  }
  const sb = createServiceClient();
  if (revision === 0) {
    const { error } = await sb.from("project_workspaces").insert({
      user_id: a.user.id, tasks: body.tasks, agent_setup: body.agentSetup,
      revision: 1, updated_at: new Date().toISOString(),
    });
    if (error) return NextResponse.json({ error: "Workspace changed or migration 014 is missing" }, { status: 409 });
    return NextResponse.json({ ok: true, revision: 1 });
  }
  const { data, error } = await sb.from("project_workspaces").update({
    tasks: body.tasks, agent_setup: body.agentSetup, revision: (revision as number) + 1,
    updated_at: new Date().toISOString(),
  }).eq("user_id", a.user.id).eq("revision", revision).select("revision").maybeSingle();
  if (error) return NextResponse.json({ error: "Could not save workspace" }, { status: 503 });
  if (!data) return NextResponse.json({ error: "Workspace changed elsewhere. Reload before editing." }, { status: 409 });
  return NextResponse.json({ ok: true, revision: data.revision });
}
