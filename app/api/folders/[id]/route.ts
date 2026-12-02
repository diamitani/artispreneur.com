import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireVaultUser } from "@/lib/vault/api";
import { deleteFolder, updateFolder } from "@/lib/folders/store";

export const runtime = "nodejs";

const UpdateSchema = z
  .object({ name: z.string().trim().min(1, "Give the section a name.").max(120).optional(), color: z.string().optional() })
  .refine((v) => v.name !== undefined || v.color !== undefined, "Nothing to update.");

/** Rename or recolor a section. */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireVaultUser("folders");
  if ("error" in auth) return auth.error;
  const parsed = UpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Nothing to update." }, { status: 422 });
  const result = await updateFolder(auth.sb, auth.user.id, params.id, parsed.data);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ folder: result.folder });
}

/** Delete a section. Everything inside it stays and moves to Unfiled. */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireVaultUser("folders");
  if ("error" in auth) return auth.error;
  const ok = await deleteFolder(auth.sb, auth.user.id, params.id);
  if (!ok) return NextResponse.json({ error: "Section not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
