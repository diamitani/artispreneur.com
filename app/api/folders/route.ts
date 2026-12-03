import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireVaultUser } from "@/lib/vault/api";
import { createFolder, FOLDERS_MIGRATION_NOTICE, listFolders } from "@/lib/folders/store";
import { isFolderArea } from "@/lib/folders/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CreateSchema = z.object({
  area: z.enum(["contracts", "files"]),
  name: z.string().trim().min(1, "Give the section a name.").max(120),
  color: z.string().optional(),
});

/** The signed-in artist's sections for one area: GET /api/folders?area=contracts */
export async function GET(req: NextRequest) {
  const auth = await requireVaultUser();
  if ("error" in auth) return auth.error;
  const area = req.nextUrl.searchParams.get("area");
  if (!isFolderArea(area)) return NextResponse.json({ error: "Choose contracts or files." }, { status: 422 });
  const { folders, ready } = await listFolders(auth.sb, auth.user.id, area);
  if (!ready) return NextResponse.json({ folders: [], ready, error: FOLDERS_MIGRATION_NOTICE }, { status: 503 });
  return NextResponse.json({ folders, ready });
}

/** Create a section. */
export async function POST(req: NextRequest) {
  const auth = await requireVaultUser("folders");
  if ("error" in auth) return auth.error;
  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the name and try again." }, { status: 422 });
  const result = await createFolder(auth.sb, auth.user.id, parsed.data);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ folder: result.folder }, { status: 201 });
}
