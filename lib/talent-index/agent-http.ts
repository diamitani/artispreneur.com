/**
 * HTTP helpers shared by the Talent Index agent REST routes and MCP route.
 *
 * Public reads are rate limited per IP (or per signed-in user when present);
 * authenticated writes additionally pass through the existing contact/claim
 * handlers, which enforce their own per-user limits and audit logging.
 */
import "server-only";
import { NextResponse } from "next/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { getRequestUser } from "@/lib/supabase/server";
import {
  AgentToolError,
  AUTH_REQUIRED_TOOLS,
  executeTalentAgentTool,
  type AgentUser,
} from "./agent-tools";
import { talentAgentDeps } from "./agent-server";
import { TalentIndexUnavailable } from "./server";

export function agentJson(payload: unknown, status = 200): NextResponse {
  return NextResponse.json(payload, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

export function agentErrorResponse(error: unknown): NextResponse {
  if (error instanceof AgentToolError) {
    return agentJson(
      {
        error: error.message,
        code: error.code,
        ...(error.reasons ? { reasons: error.reasons } : {}),
      },
      error.status,
    );
  }
  if (error instanceof TalentIndexUnavailable) {
    return agentJson(
      { error: error.message, code: "talent_index_unavailable" },
      503,
    );
  }
  return agentJson(
    { error: "Talent Index agent request failed.", code: "agent_request_failed" },
    502,
  );
}

function clientKey(req: Request): string {
  const forwarded =
    req.headers.get("x-vercel-forwarded-for") ??
    req.headers.get("x-forwarded-for") ??
    "unknown";
  return forwarded.split(",")[0].trim().slice(0, 100) || "unknown";
}

/**
 * Resolve the caller and enforce the agent rate limit. Auth-required tools
 * resolve the signed-in user up front so unauthenticated calls fail with a
 * correct 401 before any data access; public tools stay anonymous-friendly.
 */
export async function runAgentTool(
  req: Request,
  tool: string,
  args: unknown,
): Promise<Record<string, unknown>> {
  let user: AgentUser | null = null;
  if (AUTH_REQUIRED_TOOLS.has(tool)) {
    user = await getRequestUser();
    if (!user) {
      throw new AgentToolError(
        401,
        "authentication_required",
        `Sign in to Artispreneur to use ${tool}.`,
      );
    }
  }
  const rate = await checkEndpointRateLimit(
    user ? `user:${user.id}` : `ip:${clientKey(req)}`,
    "talent-index-agent",
  );
  if (!rate.allowed) {
    throw new AgentToolError(
      429,
      "rate_limited",
      "Too many Talent Index agent requests. Try again later.",
    );
  }
  return executeTalentAgentTool(tool, args, user, talentAgentDeps);
}

/** Parse a JSON request body, treating an empty/invalid body as {}. */
export async function readJsonBody(req: Request): Promise<Record<string, unknown>> {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return {};
  return body as Record<string, unknown>;
}

/** Query-string search args with numeric/boolean coercion for REST callers. */
export function searchArgsFromUrl(req: Request): Record<string, unknown> {
  const params = new URL(req.url).searchParams;
  const args: Record<string, unknown> = {};
  for (const [key, value] of Array.from(params.entries())) {
    if (key === "limit" || key === "offset") {
      const parsed = Number(value);
      args[key] = Number.isInteger(parsed) ? parsed : value;
    } else if (key === "verified_only" || key === "contact_route_only") {
      args[key] = value === "true" ? true : value === "false" ? false : value;
    } else {
      args[key] = value;
    }
  }
  return args;
}
