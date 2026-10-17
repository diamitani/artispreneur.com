import { NextRequest, NextResponse } from "next/server";
import { strToU8, zipSync } from "fflate";
import { buildPack, PACK_ROOT } from "@/lib/export/pack";
import { createServiceClient, getRequestUser } from "@/lib/supabase/server";
import { getTier } from "@/lib/entitlements";
import { tierAtLeast } from "@/lib/tiers";
import { ownedSkus } from "@/lib/downloads/server";
import { purchaseCovers } from "@/lib/downloads/catalog";

export const runtime = "nodejs";

/**
 * GET /api/skills/export-all — "download everything": every skill and prompt
 * plus ready-made setups for ChatGPT (Custom GPT / Projects), Claude, Cursor,
 * Codex and any custom-instructions tool. All-Access members and owners of
 * the Complete library (a paid download) only. It contains no user data.
 */
export async function GET(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to download." }, { status: 401 });
  }
  let allowed = false;
  try {
    allowed = tierAtLeast(await getTier(createServiceClient(), user.id), "all_access") ||
      purchaseCovers(await ownedSkus(user.id), "bundle:complete-library");
  } catch {
    return NextResponse.json({ error: "Purchases are unavailable right now. Try again shortly." }, { status: 503 });
  }
  if (!allowed) {
    // A click from a page lands on the offer; the fetch() caller gets JSON.
    if ((req.headers.get("accept") ?? "").includes("text/html")) {
      return NextResponse.redirect(new URL("/marketplace?tab=downloads&buy=bundle%3Acomplete-library", req.url));
    }
    return NextResponse.json({
      error: "The full skill pack comes with All-Access, or buy the Complete library download.",
      buy: "/marketplace?tab=downloads&buy=bundle%3Acomplete-library",
    }, { status: 402 });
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
