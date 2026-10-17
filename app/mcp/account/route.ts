import { handleAccountMcp } from "@/lib/mcp/account";

// Signed-in MCP for plugin marketplaces (Claude, ChatGPT, Grok, any MCP client).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = handleAccountMcp;
export const GET = handleAccountMcp;
export const DELETE = handleAccountMcp;
