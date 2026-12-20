import {
  agentErrorResponse,
  agentJson,
  readJsonBody,
  runAgentTool,
} from "@/lib/talent-index/agent-http";

/**
 * POST /api/talent-index/agent/entities/:entityId/contact-requests:
 * agent find_contact_route. Signed-in only. With purpose+message, queues a
 * contact request for review via the existing contact flow; nothing is
 * sent and no private contact value is returned.
 */
export async function POST(
  req: Request,
  { params }: { params: { entityId: string } },
) {
  try {
    const body = await readJsonBody(req);
    const queuesRequest = Boolean(body.purpose && body.message);
    return agentJson(
      await runAgentTool(req, "find_contact_route", {
        ...body,
        entity_id: params.entityId,
      }),
      queuesRequest ? 201 : 200,
    );
  } catch (error) {
    return agentErrorResponse(error);
  }
}
