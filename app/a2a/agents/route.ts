import { NextResponse } from "next/server";
import { a2aAgents, a2aEnabled } from "@/lib/a2a/registry";

export const dynamic = "force-dynamic";

/** Directory of the Agent Cards this site serves. Public. */
export async function GET(req: Request) {
  if (!a2aEnabled()) return NextResponse.json({ error: "a2a_not_enabled" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  const origin = new URL(req.url).origin;
  return NextResponse.json({
    protocolVersion: "1.0",
    agents: a2aAgents().map((a) => ({ id: a.slug, name: a.name, skills: a.skills.map((s) => s.id), agentCard: `${origin}/a2a/agents/${a.slug}/agent-card.json` })),
  }, { headers: { "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" } });
}
