import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { LibraryUnavailableError, listLibrary } from "@/lib/files/library";
import { listFolders } from "@/lib/folders/store";
import { getUserStorageQuota } from "@/lib/catana/storage";
import { listStorageAddons } from "@/lib/storage/addons-server";
import { STORAGE_ADDONS, storageAddonsEnabled } from "@/lib/storage/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/files: the signed-in artist's library (uploads + files the agents
 * made, each with a download link), storage used vs limit, their add-ons and
 * the add-ons on sale.
 */
export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Files aren't configured yet." }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to see your files." }, { status: 401 });
  const sb = createServiceClient();
  try {
    const [library, quota, addons, folders] = await Promise.all([
      listLibrary(sb, user.id),
      getUserStorageQuota(sb, user.id),
      listStorageAddons(sb, user.id),
      listFolders(sb, user.id, "files"),
    ]);
    return NextResponse.json({
      items: library.items,
      // Sections the artist made, and whether sections are set up (migration 053).
      folders: folders.folders,
      foldersReady: folders.ready,
      partial: library.partial,
      quota,
      addons,
      store: {
        enabled: storageAddonsEnabled(),
        offers: STORAGE_ADDONS.map((a) => ({ id: a.id, name: a.name, bytes: a.bytes, priceCents: a.priceCents })),
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    if (err instanceof LibraryUnavailableError) return NextResponse.json({ error: "Your files couldn't be loaded. Try again shortly." }, { status: 503 });
    console.error("[api/files] list:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Your files couldn't be loaded. Try again shortly." }, { status: 502 });
  }
}
