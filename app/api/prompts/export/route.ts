import { NextRequest, NextResponse } from "next/server";
import { PROMPTS } from "@/lib/prompts";
import { promptsCsv, promptsMarkdown } from "@/lib/export/pack";

export const runtime = "nodejs";

const FORMATS = {
  md: { type: "text/markdown; charset=utf-8", ext: "md", body: () => promptsMarkdown() },
  csv: { type: "text/csv; charset=utf-8", ext: "csv", body: () => promptsCsv() },
  json: { type: "application/json; charset=utf-8", ext: "json", body: () => JSON.stringify(PROMPTS, null, 2) },
} as const;

/** GET /api/prompts/export?format=md|csv|json — the public prompt library, no sign-in needed. */
export async function GET(req: NextRequest) {
  const key = (req.nextUrl.searchParams.get("format") ?? "md") as keyof typeof FORMATS;
  const f = FORMATS[key];
  if (!f) return NextResponse.json({ error: "format must be md, csv or json" }, { status: 400 });
  return new Response(f.body(), {
    headers: {
      "content-type": f.type,
      "content-disposition": `attachment; filename="artispreneur-prompt-library.${f.ext}"`,
      "cache-control": "public, max-age=3600",
    },
  });
}
