import { NextRequest, NextResponse } from "next/server";
import { MIGRATION_NOTICE, requireVaultUser } from "@/lib/vault/api";
import {
  CONTRACTS_BUCKET,
  SIGNED_ALLOWED,
  SIGNED_MAX_BYTES,
  UPLOADED_TEMPLATE_ID,
  logContractEvent,
  safeFileName,
} from "@/lib/vault/contracts";
import { FOLDERS_MIGRATION_NOTICE, folderBelongsTo } from "@/lib/folders/store";
import { UUID_RE } from "@/lib/folders/shared";

export const runtime = "nodejs";

const STATUSES = new Set(["draft", "final", "sent", "signed"]);

/**
 * Add a document the artist already has (a signed deal, a PDF from a lawyer, a
 * photo of a paper agreement) as its own contract record. The file is stored
 * privately in the same bucket as signed copies; nothing in it is read, edited
 * or invented. Multipart fields: file (required), title, counterparty, status,
 * folderId.
 */
export async function POST(req: NextRequest) {
  const auth = await requireVaultUser("vault-contracts");
  if ("error" in auth) return auth.error;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") return NextResponse.json({ error: "Choose the PDF or photo to add." }, { status: 422 });
  if (file.size === 0 || file.size > SIGNED_MAX_BYTES) return NextResponse.json({ error: "Files must be under 15 MB." }, { status: 422 });
  const ext = SIGNED_ALLOWED[file.type];
  if (!ext) return NextResponse.json({ error: "Upload a PDF, JPG or PNG." }, { status: 415 });

  const text = (key: string, max: number) => {
    const v = form?.get(key);
    return typeof v === "string" ? v.trim().slice(0, max) : "";
  };
  const cleanFileName = safeFileName(file.name);
  const title = text("title", 200) || cleanFileName.replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[-_]+/g, " ").trim() || "Uploaded document";
  const counterparty = text("counterparty", 200) || null;
  const requested = text("status", 20);
  const status = STATUSES.has(requested) ? requested : "final";
  const rawFolder = text("folderId", 40);
  const folderId = UUID_RE.test(rawFolder) ? rawFolder : null;
  if (folderId && !(await folderBelongsTo(auth.sb, auth.user.id, "contracts", folderId))) {
    return NextResponse.json({ error: "That section doesn't exist." }, { status: 404 });
  }

  const id = crypto.randomUUID();
  const path = `${auth.user.id}/${id}/${crypto.randomUUID()}${ext}`;
  const { error: upErr } = await auth.sb.storage.from(CONTRACTS_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (upErr) return NextResponse.json({ error: "Secure storage isn't ready. Apply migration 024 in Supabase." }, { status: 503 });

  const now = new Date().toISOString();
  const { error } = await auth.sb.from("artist_contracts").insert({
    id,
    user_id: auth.user.id,
    template_id: UPLOADED_TEMPLATE_ID,
    title,
    status,
    counterparty_name: counterparty,
    inputs: { uploaded: true },
    body: "",
    signed_file_path: path,
    signed_file_name: cleanFileName,
    signed_at: status === "signed" ? now : null,
    ...(folderId ? { folder_id: folderId } : {}),
  });
  if (error) {
    await auth.sb.storage.from(CONTRACTS_BUCKET).remove([path]);
    return NextResponse.json({ error: folderId ? FOLDERS_MIGRATION_NOTICE : MIGRATION_NOTICE }, { status: 503 });
  }

  await logContractEvent(auth.sb, auth.user.id, id, "created", `Uploaded document: ${cleanFileName}`);
  return NextResponse.json({ id }, { status: 201 });
}
