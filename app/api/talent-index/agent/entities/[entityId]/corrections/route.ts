import {
  agentErrorResponse,
  agentJson,
  readJsonBody,
  runAgentTool,
} from "@/lib/talent-index/agent-http";

/**
 * POST /api/talent-index/agent/entities/:entityId/corrections:
 * agent submit_correction. Signed-in only. Queues a public-field
 * correction for review; nothing is published until reviewed.
 */
export async function POST(
  req: Request,
  { params }: { params: { entityId: string } },
) {
  try {
    const body = await readJsonBody(req);
    return agentJson(
      await runAgentTool(req, "submit_correction", {
        ...body,
        entity_id: params.entityId,
      }),
      201,
    );
  } catch (error) {
    return agentErrorResponse(error);
  }
}
