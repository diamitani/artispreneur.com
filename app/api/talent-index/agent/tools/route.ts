import { agentJson } from "@/lib/talent-index/agent-http";
import {
  AGENT_MCP_INSTRUCTIONS,
  AGENT_MCP_SERVER_INFO,
  TALENT_AGENT_TOOLS,
} from "@/lib/talent-index/agent-tools";

/**
 * GET /api/talent-index/agent/tools: tool discovery for agent builders.
 * Static definitions only; works before the Talent Index migration is
 * applied and exposes no entity or contact data.
 */
export async function GET() {
  return agentJson({
    server: AGENT_MCP_SERVER_INFO,
    instructions: AGENT_MCP_INSTRUCTIONS,
    mcp_endpoint: "/api/talent-index/agent/mcp",
    tools: TALENT_AGENT_TOOLS,
  });
}
