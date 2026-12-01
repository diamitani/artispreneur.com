import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { EPK_PDF_VIEWS, renderEpkPdf, type EpkPdfView } from "@/lib/epk/pdf";
import { takeToken } from "@/lib/rate-limit";
import { slugify } from "@/lib/epk/epk-builder-engine";
import { saveEpkPdfCopy } from "@/lib/files/store";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Owner-checked, direct export from the saved design. A copy is saved to the
 * artist's Files (agent-files bucket, replacing the previous copy of this
 * view) so it can be downloaded again later; the download never waits on a
 * failed save.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const view = req.nextUrl.searchParams.get("view") || "general";
  if (!EPK_PDF_VIEWS.includes(view as EpkPdfView)) return NextResponse.json({ error: "Unknown EPK view" }, { status: 400 });
  const sb = createServiceClient();
  const { data, error } = await sb.from("epk_packages").select("package").eq("user_id", user.id).eq("id", params.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load EPK" }, { status: 503 });
  if (!data?.package) return NextResponse.json({ error: "EPK not found" }, { status: 404 });
  const pkg = data.package;
  if (!pkg.pdfPrintableHtml) return NextResponse.json({ error: "Rebuild this older EPK to export its design" }, { status: 422 });
  const rate = await takeToken({ key: `epk-pdf:${user.id}`, capacity: 8, refillPerSecond: 1 / 30 });
  if (!rate.allowed) return NextResponse.json({ error: "Please wait before exporting another PDF." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  try {
    const pdf = await renderEpkPdf(pkg.pdfPrintableHtml, view as EpkPdfView);
    const filename = `${slugify(pkg.inputs?.artistName || "artist")}_epk_${view}.pdf`;
    const bytes = new Uint8Array(pdf);
    const saved = await saveEpkPdfCopy(sb, { userId: user.id, title: `${pkg.inputs?.artistName || "Artist"} EPK ${view}`, bytes });
    return new NextResponse(bytes, { headers: {
      "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "private, no-store",
      ...(saved ? { "X-Saved-File-Id": saved.file_id, "X-Saved-File-Url": saved.download_url } : {}),
    } });
  } catch (error) {
    console.error("[epk-pdf]", error instanceof Error ? error.message : "render failed");
    return NextResponse.json({ error: "PDF export failed. Your saved EPK is unchanged; try again from My EPKs." }, { status: 503 });
  }
}
