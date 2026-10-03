import { NextResponse } from "next/server";
import { strToU8, zipSync } from "fflate";
import { buildPack, PACK_ROOT } from "@/lib/export/pack";
import { getRequestUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * GET /api/skills/export-all — "download everything": every skill and prompt
 * plus ready-made setups for ChatGPT (Custom GPT / Projects), Claude, Cursor,
 * Codex and any custom-instructions tool. Signed-in members only. The pack is
 * the public skill and prompt library; it contains no user data.
 */
export async function GET() {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to download." }, { status: 401 });
  }
  const files: Record<string, Uint8Array> = {};
  for (const [path, text] of Object.entries(buildPack())) files[path] = strToU8(text);
  const zip = zipSync(files, { level: 6 });
  return new Response(new Blob([zip as BlobPart], { type: "application/zip" }), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${PACK_ROOT}.zip"`,
      "cache-control": "no-store",
    },
  });
}
