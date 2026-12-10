import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser } from "@/lib/supabase/server";
import { epkSkillPreviewEnabled } from "@/lib/artie/epk-preview";

const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export const dynamic = "force-dynamic";
export async function GET(_req: NextRequest, { params }: { params: { id: string; format: string } }) {
  const headers = { "Cache-Control": "private, no-store" };
  const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404, headers });
  if (!epkSkillPreviewEnabled() || !UUID.test(params.id) || !["html", "pdf"].includes(params.format)) return notFound();
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "sign_in_required" }, { status: 401, headers });
  const html = params.format === "html";
  const column = html ? "html" as const : "pdf_base64" as const;
  const { data, error } = await createServiceClient({ fetchCache: "no-store" }).from("artie_epk_preview_runs")
    .select(column).eq("id", params.id).eq("user_id", user.id).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error) return NextResponse.json({ error: "storage_unavailable" }, { status: 503, headers });
  const artifact = data as { html?: string; pdf_base64?: string } | null;
  if (!artifact?.[column]) return notFound();
  return new NextResponse(html ? artifact.html : new Uint8Array(Buffer.from(artifact.pdf_base64!, "base64")), {
    headers: {
      ...headers,
      "Content-Type": html ? "text/html; charset=utf-8" : "application/pdf",
      "Content-Disposition": `attachment; filename="press-kit.${params.format}"`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'",
    },
  });
}
