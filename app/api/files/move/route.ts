import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireVaultUser } from "@/lib/vault/api";
import { FOLDERS_MIGRATION_NOTICE, folderBelongsTo } from "@/lib/folders/store";

export const runtime = "nodejs";

const MoveSchema = z.object({
  items: z
    .array(z.object({ id: z.string().uuid(), origin: z.enum(["upload", "generated"]) }))
    .min(1, "Choose at least one file.")
    .max(50),
  /** A section id, or null to take the files out of their section. */
  folderId: z.string().uuid().nullable(),
});

/**
 * Move files into a section (or back to Unfiled). Covers both kinds of file in
 * the library: uploads (chat_attachments) and files the agents made
 * (agent_files). Only the signed-in artist's own rows are touched, and the
 * section must be theirs and belong to Files.
 */
export async function POST(req: NextRequest) {
  const auth = await requireVaultUser("folders");
  if ("error" in auth) return auth.error;
  const parsed = MoveSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the request and try again." }, { status: 422 });
  const { items, folderId } = parsed.data;

  if (folderId && !(await folderBelongsTo(auth.sb, auth.user.id, "files", folderId))) {
    return NextResponse.json({ error: "That section doesn't exist." }, { status: 404 });
  }

  const idsFor = (origin: "upload" | "generated") => items.filter((i) => i.origin === origin).map((i) => i.id);
  const targets = [
    { table: "chat_attachments", ids: idsFor("upload") },
    { table: "agent_files", ids: idsFor("generated") },
  ];

  let moved = 0;
  for (const { table, ids } of targets) {
    if (!ids.length) continue;
    const { data, error } = await auth.sb
      .from(table)
      .update({ folder_id: folderId })
      .eq("user_id", auth.user.id)
      .in("id", ids)
      .select("id");
    // Fails on its own only when migration 053 isn't applied: say so plainly.
    if (error) return NextResponse.json({ error: FOLDERS_MIGRATION_NOTICE }, { status: 503 });
    moved += data?.length ?? 0;
  }
  if (moved === 0) return NextResponse.json({ error: "Those files weren't found." }, { status: 404 });
  return NextResponse.json({ ok: true, moved });
}
