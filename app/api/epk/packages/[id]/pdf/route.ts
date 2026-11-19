import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { EPK_PDF_VIEWS, renderEpkPdf, type EpkPdfView } from "@/lib/epk/pdf";
import { takeToken } from "@/lib/rate-limit";
import { slugify } from "@/lib/epk/epk-builder-engine";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Owner-checked, direct export from the saved design. No storage bucket or migration needed. */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const view = req.nextUrl.searchParams.get("view") || "general";
  if (!EPK_PDF_VIEWS.includes(view as EpkPdfView)) return NextResponse.json({ error: "Unknown EPK view" }, { status: 400 });
  const { data, error } = await createServiceClient().from("epk_packages").select("package").eq("user_id", user.id).eq("id", params.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load EPK" }, { status: 503 });
  if (!data?.package) return NextResponse.json({ error: "EPK not found" }, { status: 404 });
  const pkg = data.package;
  if (!pkg.pdfPrintableHtml) return NextResponse.json({ error: "Rebuild this older EPK to export its design" }, { status: 422 });
  const rate = await takeToken({ key: `epk-pdf:${user.id}`, capacity: 8, refillPerSecond: 1 / 30 });
  if (!rate.allowed) return NextResponse.json({ error: "Please wait before exporting another PDF." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  try {
    const pdf = await renderEpkPdf(pkg.pdfPrintableHtml, view as EpkPdfView);
    const filename = `${slugify(pkg.inputs?.artistName || "artist")}_epk_${view}.pdf`;
    return new NextResponse(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[epk-pdf]", error instanceof Error ? error.message : "render failed");
    return NextResponse.json({ error: "PDF export failed. Your saved EPK is unchanged; try again from My EPKs." }, { status: 503 });
  }
}
