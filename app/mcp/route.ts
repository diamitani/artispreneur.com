import { handleUnifiedMcp } from "@/lib/mcp/unified";

// Unified MCP endpoint: all 17 tools on one endpoint. Public tools work
// anonymously; account tools need a bearer token (per-tool OAuth challenge).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = handleUnifiedMcp;
export const GET = handleUnifiedMcp;
export const DELETE = handleUnifiedMcp;
