import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { sourceZip, validateVector } from "@/lib/agent/source-artifacts";
import { isUuid } from "@/lib/desks/server";

/** Owner-checked download only. Generated HTML/SVG/code never runs on the app origin. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to download your artifact." }, { status: 401 });
  if (!isUuid(params.id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { data: item } = await createServiceClient().from("desk_items").select("title, body, payload").eq("id", params.id).eq("user_id", user.id).maybeSingle();
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const kind = item.payload?.artifactKind;
  if (kind !== "svg" && kind !== "source") return NextResponse.json({ error: "Not an artifact" }, { status: 404 });
  try {
    let bytes: Uint8Array;
    if (kind === "svg") { validateVector(item.body); bytes = new TextEncoder().encode(item.body); }
    else bytes = sourceZip(JSON.parse(item.body));
    const name = String(item.title).replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 80) || "artifact";
    return new NextResponse(bytes as BodyInit, { headers: {
      "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${name}.${kind === "svg" ? "svg" : "zip"}"`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox; default-src 'none'",
    } });
  } catch { return NextResponse.json({ error: "Artifact could not be opened." }, { status: 422 }); }
}
