import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { decideAction, getOwnedAction, isMissingTable, type AgentActionRow } from "@/lib/integrations/server";
import { previewArgs, approvalBinding } from "@/lib/integrations/actions";

/**
 * /api/agent/actions/[id] — one outward action the agent proposed.
 *
 * GET   current status (the approval card polls this after a reload)
 * POST  { decision: "approve" | "cancel" } — the artist's answer.
 *
 * Only the signed-in owner can see or decide an action. Approve runs it
 * through the artist's connected app exactly once.
 */

const DecisionSchema = z.object({ decision: z.enum(["approve", "cancel"]) });
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Params = { params: { id: string } };

/** What the browser may see: no raw provider payloads beyond a short preview. */
function publicView(row: AgentActionRow) {
  return {
    id: row.id,
    status: row.status,
    summary: row.summary,
    app: row.toolkit_slug,
    action: row.tool_slug,
    arguments: [{ key: "selected account", value: approvalBinding(row.arguments)?.accountId ?? "Unbound older request. Cancel and recreate." }, ...previewArgs(row.arguments)],
    error: row.error,
    result_preview:
      row.status === "done" && row.result != null
        ? JSON.stringify(row.result).slice(0, 500)
        : null,
    created_at: row.created_at,
    completed_at: row.completed_at,
  };
}

async function requireUser() {
  if (!isSupabaseConfigured()) {
    return { error: NextResponse.json({ error: "Approvals need the database, which isn't configured." }, { status: 503 }) };
  }
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  const rate = await checkEndpointRateLimit(user.id, "agent-actions");
  if (!rate.allowed) {
    return {
      error: NextResponse.json(
        { error: `Too many requests. Try again in ${rate.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
      ),
    };
  }
  return { user };
}

export async function GET(_req: NextRequest, { params }: Params) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: "Action not found." }, { status: 404 });
  const { row, error } = await getOwnedAction(createServiceClient(), auth.user.id, params.id);
  if (error) {
    return NextResponse.json(
      { error: isMissingTable(error) ? "Approvals aren't set up yet." : "Couldn't load that action." },
      { status: isMissingTable(error) ? 503 : 502 },
    );
  }
  if (!row) return NextResponse.json({ error: "Action not found." }, { status: 404 });
  return NextResponse.json({ action: publicView(row) });
}

export async function POST(req: NextRequest, { params }: Params) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: "Action not found." }, { status: 404 });
  const parsed = DecisionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Send { "decision": "approve" } or { "decision": "cancel" }.' }, { status: 422 });
  }
  const outcome = await decideAction(createServiceClient(), auth.user.id, params.id, parsed.data.decision);
  if (!outcome.ok) return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  return NextResponse.json({ action: publicView(outcome.row) });
}
