import {
  agentErrorResponse,
  agentJson,
  runAgentTool,
} from "@/lib/talent-index/agent-http";

/** GET /api/talent-index/agent/entities/:entityId/similar: find_similar_talent. */
export async function GET(
  req: Request,
  { params }: { params: { entityId: string } },
) {
  try {
    const limitParam = new URL(req.url).searchParams.get("limit");
    const limit = limitParam === null ? undefined : Number(limitParam);
    return agentJson(
      await runAgentTool(req, "find_similar_talent", {
        entity_id: params.entityId,
        ...(limit === undefined ? {} : { limit }),
      }),
    );
  } catch (error) {
    return agentErrorResponse(error);
  }
}
