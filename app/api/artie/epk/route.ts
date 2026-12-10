import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser } from "@/lib/supabase/server";
import { takeToken } from "@/lib/rate-limit";
import { epkSkillPreviewEnabled } from "@/lib/artie/epk-preview";
import { premiumBrief, executePremiumEpkTeam } from "@/lib/epk/premium-epk";
import { renderEpkPdf } from "@/lib/epk/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const cap = 1_220_000;
function reply(body: object, status: number) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}
export async function POST(req: NextRequest) {
  if (!epkSkillPreviewEnabled()) return reply({ error: "preview_unavailable" }, 404);
  if (req.headers.get("origin") !== req.nextUrl.origin) return reply({ error: "unexpected_origin" }, 403);
  const user = await getRequestUser();
  if (!user) return reply({ error: "sign_in_required" }, 401);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({ error: "invalid_brief" }, 415);
  if (Number(req.headers.get("content-length")) > cap) return reply({ error: "brief_too_large" }, 413);
  const reader = req.body?.getReader();
  if (!reader) return reply({ error: "invalid_brief" }, 400);
  const chunks: Uint8Array[] = [];
  let size = 0;
  let body: unknown;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > cap) { await reader.cancel(); return reply({ error: "brief_too_large" }, 413); }
      chunks.push(value);
    }
    body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch { return reply({ error: "invalid_brief" }, 400); }
  const parsed = premiumBrief.safeParse(body);
  if (!parsed.success) return reply({ error: "invalid_brief", fields: Array.from(new Set(parsed.error.issues.map(i => i.path.join(".")))) }, 422);
  const rate = await takeToken({ key: `artie-epk-preview:${user.id}`, capacity: 2, refillPerSecond: 1 / 120 });
  if (!rate.allowed) return reply({ error: "rate_limited" }, 429);
  try {
    const result = await executePremiumEpkTeam(parsed.data, {
      render: html => renderEpkPdf(html, "general", { offlineEditorial: true }),
      async savePrivate({ html, pdf }) {
        const id = randomUUID();
        const pdf_base64 = pdf.toString("base64");
        if (Buffer.byteLength(html) > 1_250_000 || pdf_base64.length > 2_000_000) throw new Error("kit_too_large");
        const { error } = await createServiceClient().from("artie_epk_preview_runs").insert({ id, user_id: user.id, html, pdf_base64 });
        if (error) throw new Error("storage_unavailable");
        return { htmlUrl: `/api/artie/epk/${id}/html`, pdfUrl: `/api/artie/epk/${id}/pdf` };
      },
    });
    return reply(result, result.status === "needs_input" ? 422 : 201);
  } catch (err) {
    if (err instanceof Error && err.message === "kit_too_large") return reply({ error: "kit_too_large" }, 413);
    if (err instanceof Error && err.message === "storage_unavailable") return reply({ error: "storage_unavailable" }, 503);
    return reply({ error: "kit_failed" }, 503);
  }
}
