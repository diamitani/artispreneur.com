import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { getDownload } from "@/lib/downloads/catalog";
import { canDownload } from "@/lib/downloads/server";
import { buildDownloadZip } from "@/lib/downloads/package";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/downloads/:sku → the zip, for owners only. Signed-out visitors go to login and come back. */
export async function GET(req: NextRequest, { params }: { params: { sku: string } }) {
  const item = getDownload(decodeURIComponent(params.sku));
  if (!item) return NextResponse.json({ error: "Unknown download." }, { status: 404 });
  const user = await getRequestUser();
  if (!user) {
    const back = `/api/downloads/${encodeURIComponent(item.sku)}`;
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(back)}`, req.url));
  }
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Storage isn't configured." }, { status: 503 });
  const rate = await checkEndpointRateLimit(user.id, "downloads");
  if (!rate.allowed) return NextResponse.json({ error: "Too many downloads. Try again shortly." }, { status: 429 });
  let allowed = false;
  try { allowed = await canDownload(user.id, item); } catch {
    return NextResponse.json({ error: "Purchases are unavailable right now. Try again shortly." }, { status: 503 });
  }
  if (!allowed) {
    return NextResponse.redirect(new URL(`/marketplace?tab=downloads&buy=${encodeURIComponent(item.sku)}`, req.url));
  }
  const zip = buildDownloadZip(item, user.email ?? user.id, new Date().toISOString().slice(0, 10));
  const filename = `artispreneur-${item.sku.replace(":", "-")}.zip`;
  return new Response(new Blob([zip as BlobPart], { type: "application/zip" }), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}
