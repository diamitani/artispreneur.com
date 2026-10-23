/**
 * GET /api/router/v1/models: the router catalog in the OpenAI list shape.
 *
 * Public and read only: this is the same catalog the /resources page shows,
 * sourced from lib/router-catalog.ts (which derives every model id from
 * lib/model-router.ts). Listing a paid model here grants nothing: the chat
 * endpoint still rejects free tiers that request one.
 */
import { NextResponse } from "next/server";
import { getRouterCatalog } from "@/lib/router-catalog";

export const runtime = "nodejs";

export async function GET() {
  const catalog = getRouterCatalog();
  return NextResponse.json(
    {
      object: "list",
      data: catalog.models.map((m) => ({
        id: m.id,
        object: "model",
        owned_by: m.pool,
        artispreneur: { access: m.access, note: m.note },
      })),
      tools: catalog.tools,
    },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
