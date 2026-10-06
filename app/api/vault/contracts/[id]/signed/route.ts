import { NextRequest, NextResponse } from "next/server";
import { requireVaultUser } from "@/lib/vault/api";
import { CONTRACTS_BUCKET, getArtistContract, getSignedFilePath, logContractEvent } from "@/lib/vault/contracts";

export const runtime = "nodejs";

const MAX_BYTES = 15 * 1024 * 1024;
const ALLOWED: Record<string, string> = { "application/pdf": ".pdf", "image/jpeg": ".jpg", "image/png": ".png" };
/** Signed download links expire fast: long enough to open, too short to share. */
const LINK_SECONDS = 60;

function safeName(name: string): string {
  return name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120) || "signed-contract";
}

/** Upload the executed (signed) copy. Replaces any earlier signed copy. */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireVaultUser("vault-contracts");
  if ("error" in auth) return auth.error;
  const contract = await getArtistContract(auth.sb, auth.user.id, params.id);
  if (!contract) return NextResponse.json({ error: "Contract not found." }, { status: 404 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") return NextResponse.json({ error: "Choose the signed PDF or photo." }, { status: 422 });
  if (file.size === 0 || file.size > MAX_BYTES) return NextResponse.json({ error: "Files must be under 15 MB." }, { status: 422 });
  const ext = ALLOWED[file.type];
  if (!ext) return NextResponse.json({ error: "Upload a PDF, JPG or PNG." }, { status: 415 });

  const path = `${auth.user.id}/${contract.id}/${crypto.randomUUID()}${ext}`;
  const { error: upErr } = await auth.sb.storage.from(CONTRACTS_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (upErr) return NextResponse.json({ error: "Secure storage isn't ready. Apply migration 024 in Supabase." }, { status: 503 });

  const previous = await getSignedFilePath(auth.sb, auth.user.id, contract.id);
  const now = new Date().toISOString();
  const { error } = await auth.sb
    .from("artist_contracts")
    .update({
      signed_file_path: path,
      signed_file_name: safeName(file.name),
      signed_at: contract.signedAt ?? now,
      status: "signed",
      updated_at: now,
    })
    .eq("user_id", auth.user.id)
    .eq("id", contract.id);
  if (error) {
    await auth.sb.storage.from(CONTRACTS_BUCKET).remove([path]);
    return NextResponse.json({ error: "Couldn't attach that file. Try again." }, { status: 502 });
  }
  if (previous) await auth.sb.storage.from(CONTRACTS_BUCKET).remove([previous]);
  await logContractEvent(auth.sb, auth.user.id, contract.id, "signed_uploaded", safeName(file.name));
  return NextResponse.json({ ok: true, fileName: safeName(file.name) }, { status: 201 });
}

/** A 60-second link to view the signed copy. */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireVaultUser("vault-contracts");
  if ("error" in auth) return auth.error;
  const path = await getSignedFilePath(auth.sb, auth.user.id, params.id);
  if (!path) return NextResponse.json({ error: "No signed copy uploaded yet." }, { status: 404 });
  const { data, error } = await auth.sb.storage.from(CONTRACTS_BUCKET).createSignedUrl(path, LINK_SECONDS);
  if (error || !data?.signedUrl) return NextResponse.json({ error: "Couldn't open the file. Try again." }, { status: 502 });
  await logContractEvent(auth.sb, auth.user.id, params.id, "signed_downloaded");
  return NextResponse.json({ url: data.signedUrl, expiresIn: LINK_SECONDS });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireVaultUser("vault-contracts");
  if ("error" in auth) return auth.error;
  const path = await getSignedFilePath(auth.sb, auth.user.id, params.id);
  if (!path) return NextResponse.json({ error: "No signed copy to remove." }, { status: 404 });
  const { error } = await auth.sb
    .from("artist_contracts")
    .update({ signed_file_path: null, signed_file_name: null, updated_at: new Date().toISOString() })
    .eq("user_id", auth.user.id)
    .eq("id", params.id);
  if (error) return NextResponse.json({ error: "Couldn't remove it. Try again." }, { status: 502 });
  await auth.sb.storage.from(CONTRACTS_BUCKET).remove([path]);
  await logContractEvent(auth.sb, auth.user.id, params.id, "signed_removed");
  return NextResponse.json({ ok: true });
}
