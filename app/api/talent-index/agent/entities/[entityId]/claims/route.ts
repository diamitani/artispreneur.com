import {
  agentErrorResponse,
  agentJson,
  readJsonBody,
  runAgentTool,
} from "@/lib/talent-index/agent-http";

/**
 * POST /api/talent-index/agent/entities/:entityId/claims:
 * agent claim_talent_entity. Signed-in only. Creates a pending claim via
 * the existing claim flow; nothing is published or sent.
 */
export async function POST(
  req: Request,
  { params }: { params: { entityId: string } },
) {
  try {
    const body = await readJsonBody(req);
    return agentJson(
      await runAgentTool(req, "claim_talent_entity", {
        ...body,
        entity_id: params.entityId,
      }),
      201,
    );
  } catch (error) {
    return agentErrorResponse(error);
  }
}
