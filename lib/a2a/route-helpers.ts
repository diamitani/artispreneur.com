import { NextResponse } from "next/server";
import { userFromBearer } from "@/lib/mcp/account";
import { a2aAgent, a2aEnabled } from "./registry";
import { handleA2A, agentCardResponse } from "./gateway";
import { appHarness } from "./harness-adapter";

const off = () => NextResponse.json({ error: "a2a_not_enabled" }, { status: 404, headers: { "Cache-Control": "no-store" } });
const missing = () => NextResponse.json({ error: "unknown_agent" }, { status: 404, headers: { "Cache-Control": "no-store" } });

export function serveCard(req: Request, slug: string): Response {
  if (!a2aEnabled()) return off();
  const agent = a2aAgent(slug);
  return agent ? agentCardResponse(new URL(req.url).origin, agent) : missing();
}

export async function serveRpc(req: Request, slug: string): Promise<Response> {
  if (!a2aEnabled()) return off();
  const agent = a2aAgent(slug);
  if (!agent) return missing();
  const origin = new URL(req.url).origin;
  return handleA2A(req, { origin, agent, authenticate: userFromBearer, harness: appHarness(origin, req.headers.get("authorization") ?? "") });
}
