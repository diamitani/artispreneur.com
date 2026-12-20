import {
  agentErrorResponse,
  agentJson,
  runAgentTool,
  searchArgsFromUrl,
} from "@/lib/talent-index/agent-http";

/**
 * GET /api/talent-index/agent/search: agent search_talent.
 * Public fields plus contact_route_exists only. No contact values, ever.
 */
export async function GET(req: Request) {
  try {
    return agentJson(await runAgentTool(req, "search_talent", searchArgsFromUrl(req)));
  } catch (error) {
    return agentErrorResponse(error);
  }
}
