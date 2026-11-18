import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// URL of the Diagrid Durable Agent Runner
const DURABLE_RUNNER_URL = process.env.DIAGRID_AGENT_RUNNER_URL || "http://127.0.0.1:8006";

/**
 * POST /api/harness/durable
 * Triggers a durable workflow execution for an Artispreneur agent.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getRequestUser().catch(() => null);
    const body = await req.json().catch(() => ({}));
    const { task, artistContext } = body;

    if (!task) {
      return NextResponse.json({ error: "task is required" }, { status: 400 });
    }

    // Call Diagrid DaprWorkflowDeepAgentRunner endpoint
    const response = await fetch(`${DURABLE_RUNNER_URL}/agent/run`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        task: task,
        session_id: user ? `user_${user.id}` : `session_${Date.now()}`,
        metadata: {
          platform: "artispreneur",
          userId: user?.id,
          artistContext: artistContext || { genre: "Indie Pop", stageName: "Patrick" },
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        {
          error: "durable_agent_error",
          details: errText,
          hint: "Ensure the Diagrid runner is running on port 8006 (`diagrid dev run ... -- uv run python server.py`)",
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json({
      success: true,
      instance_id: data.instance_id || data.workflow_id,
      status: data.status || "started",
      result: data,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error: "failed_to_connect_to_durable_runner",
        message: error.message,
        runner_url: DURABLE_RUNNER_URL,
        hint: "Start the runner using: diagrid dev run --project default --id my-agent --app-port 8006 -- uv run python server.py",
      },
      { status: 503 }
    );
  }
}

/**
 * GET /api/harness/durable?workflow_id=...
 * Retrieves the live status of a durable agent workflow execution.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const workflowId = searchParams.get("workflow_id");

  if (!workflowId) {
    return NextResponse.json({ error: "workflow_id query parameter is required" }, { status: 400 });
  }

  try {
    const response = await fetch(`${DURABLE_RUNNER_URL}/agent/run/${workflowId}`);
    if (!response.ok) {
      return NextResponse.json({ error: "workflow_not_found" }, { status: response.status });
    }
    const data = await response.json();
    return NextResponse.json({ success: true, workflow: data });
  } catch (error: any) {
    return NextResponse.json(
      { error: "runner_connection_failed", message: error.message },
      { status: 503 }
    );
  }
}
