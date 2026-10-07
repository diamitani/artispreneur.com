import { handlePublicMcp } from "@/lib/mcp/public";

// Outside /api: public catalog reads never need Supabase session middleware.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = handlePublicMcp;
export const GET = handlePublicMcp;
export const DELETE = handlePublicMcp;
