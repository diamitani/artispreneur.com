import { NextRequest, NextResponse } from "next/server";
import { dbError, deskContext } from "@/lib/desks/server";
import { getOwnedItem } from "@/lib/desks/items";
import { isVideoPayload } from "@/lib/video/hyperframes";
import { buildProjectZip } from "@/lib/video/project";

/** GET — download the video as a HyperFrames project (.zip). */
export async function GET(_req: NextRequest, { params }: { params: { id: string; itemId: string } }) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;

  const { data: item, error } = await getOwnedItem(sb, user.id, params.id, params.itemId);
  if (error) return dbError(error, "load the video");
  if (!item || !isVideoPayload(item.payload)) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }
  const { filename, bytes } = buildProjectZip(item.payload.spec);
  return new Response(new Blob([bytes as BlobPart], { type: "application/zip" }), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}
