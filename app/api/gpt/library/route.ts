import { NextResponse } from "next/server";
import { gptContext } from "@/lib/gpt/auth";
import { listLibrary } from "@/lib/library/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/gpt/library — titles and dates of saved work (not the full text). */
export async function GET(req: Request) {
  const ctx = await gptContext(req);
  if (ctx instanceof NextResponse) return ctx;
  const items = await listLibrary(ctx.sb, ctx.userId, 50);
  return NextResponse.json({ items: items.map((i) => ({ title: i.title, type: i.typeLabel, updated: i.updatedAt, source: i.source })) });
}
