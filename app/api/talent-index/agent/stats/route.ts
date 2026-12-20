import {
  agentErrorResponse,
  agentJson,
  runAgentTool,
} from "@/lib/talent-index/agent-http";

/** GET /api/talent-index/agent/stats: agent get_index_stats. Aggregate only. */
export async function GET(req: Request) {
  try {
    return agentJson(await runAgentTool(req, "get_index_stats", {}));
  } catch (error) {
    return agentErrorResponse(error);
  }
}
