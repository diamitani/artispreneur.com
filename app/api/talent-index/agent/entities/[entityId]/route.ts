import {
  agentErrorResponse,
  agentJson,
  runAgentTool,
} from "@/lib/talent-index/agent-http";

/** GET /api/talent-index/agent/entities/:entityId: agent get_talent_entity. */
export async function GET(
  req: Request,
  { params }: { params: { entityId: string } },
) {
  try {
    return agentJson(
      await runAgentTool(req, "get_talent_entity", { entity_id: params.entityId }),
    );
  } catch (error) {
    return agentErrorResponse(error);
  }
}
