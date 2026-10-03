import { NextResponse } from "next/server";
import { buildOpenApi } from "@/lib/gpt/openapi";

export const dynamic = "force-dynamic";

/** GET /api/gpt/openapi — public schema ChatGPT imports (contains no secrets). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") ?? url.host;
  const proto = req.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  return NextResponse.json(buildOpenApi(`${proto}://${host}`));
}
