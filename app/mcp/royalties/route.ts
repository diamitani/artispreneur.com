import { handleRoyaltiesMcp } from "@/lib/mcp/royalties";

// Custom royalties MCP (PRO & Royalties agent). OAuth: same as /mcp/account.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = handleRoyaltiesMcp;
export const GET = handleRoyaltiesMcp;
