import { NextRequest, NextResponse } from "next/server";
import { requireVaultUser, UpdateContractSchema } from "@/lib/vault/api";
import { getArtistContract, listContractEvents, logContractEvent } from "@/lib/vault/contracts";
import { FOLDERS_MIGRATION_NOTICE, folderBelongsTo } from "@/lib/folders/store";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireVaultUser();
  if ("error" in auth) return auth.error;
  const contract = await getArtistContract(auth.sb, auth.user.id, params.id);
  if (!contract) return NextResponse.json({ error: "Contract not found." }, { status: 404 });
  const events = await listContractEvents(auth.sb, auth.user.id, contract.id);
  return NextResponse.json({ contract, events });
}

/** Rename, change status, move to a section, or save an edited body. */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireVaultUser("vault-contracts");
  if ("error" in auth) return auth.error;
  const parsed = UpdateContractSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Nothing to update." }, { status: 422 });

  const existing = await getArtistContract(auth.sb, auth.user.id, params.id);
  if (!existing) return NextResponse.json({ error: "Contract not found." }, { status: 404 });

  const folderId = parsed.data.folderId;
  if (folderId && !(await folderBelongsTo(auth.sb, auth.user.id, "contracts", folderId))) {
    return NextResponse.json({ error: "That section doesn't exist." }, { status: 404 });
  }

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (folderId !== undefined) patch.folder_id = folderId;
  if (parsed.data.title !== undefined) patch.title = parsed.data.title;
  if (parsed.data.body !== undefined) patch.body = parsed.data.body;
  if (parsed.data.status !== undefined) {
    patch.status = parsed.data.status;
    if (parsed.data.status === "signed" && !existing.signedAt) patch.signed_at = new Date().toISOString();
  }

  const { error } = await auth.sb.from("artist_contracts").update(patch).eq("user_id", auth.user.id).eq("id", existing.id);
  if (error) {
    // Moving fails on its own when migration 053 isn't applied: say so plainly.
    if (folderId !== undefined) return NextResponse.json({ error: FOLDERS_MIGRATION_NOTICE }, { status: 503 });
    return NextResponse.json({ error: "Couldn't save that change. Try again." }, { status: 502 });
  }

  if (parsed.data.status !== undefined && parsed.data.status !== existing.status) {
    await logContractEvent(auth.sb, auth.user.id, existing.id, "status_changed", `${existing.status} → ${parsed.data.status}`);
  }
  if (parsed.data.body !== undefined || parsed.data.title !== undefined) {
    await logContractEvent(auth.sb, auth.user.id, existing.id, "edited", parsed.data.body !== undefined ? "Document text" : "Title");
  }
  if (folderId !== undefined && folderId !== existing.folderId) {
    await logContractEvent(auth.sb, auth.user.id, existing.id, "edited", folderId ? "Moved to a section" : "Taken out of its section");
  }
  return NextResponse.json({ ok: true });
}
