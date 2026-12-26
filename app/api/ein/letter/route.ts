import { NextRequest, NextResponse } from "next/server";
import { requireVaultUser } from "@/lib/vault/api";
import { writeEin } from "@/lib/ein/status";
import { storeAgentFile } from "@/lib/files/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_BYTES = 4 * 1024 * 1024;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/** GET: the saved letter's download link, if there is one. */
export async function GET() {
  const auth = await requireVaultUser();
  if ("error" in auth) return auth.error;
  const { data, error } = await auth.sb.from("artist_ein").select("letter_file_id,letter_saved_at").eq("user_id", auth.user.id).maybeSingle();
  if (error) return json({ error: "Couldn't check for your letter." }, 503);
  return json({ letter: data?.letter_file_id ? { url: `/api/files/${data.letter_file_id}`, savedAt: data.letter_saved_at } : null });
}

/** POST the IRS confirmation letter (PDF). It goes to the artist's private Files and marks step 1 done. */
export async function POST(req: NextRequest) {
  const auth = await requireVaultUser("folders");
  if ("error" in auth) return auth.error;
  const { sb, user } = auth;
  if (req.headers.get("origin") !== req.nextUrl.origin) return json({ error: "Use this page to do that." }, 403);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES + 10_000) return json({ error: "That file is over 4 MB." }, 413);
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof Blob) || file.size === 0 || file.size > MAX_BYTES) return json({ error: "Choose a PDF under 4 MB." }, 422);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") return json({ error: "That isn't a PDF. Upload the letter the IRS gave you." }, 422);

  let stored;
  try {
    stored = await storeAgentFile(sb, { userId: user.id, title: "IRS EIN confirmation letter", format: "pdf", bytes, source: "ein_letter" });
  } catch {
    return json({ error: "Couldn't save the letter. Try again." }, 502);
  }
  const done = await writeEin(sb, user.id, "done", "letter-upload");
  if (!done.ok) return json({ error: done.error }, 503);
  const now = new Date().toISOString();
  const { error } = await sb.from("artist_ein").update({ letter_file_id: stored.file_id, letter_saved_at: now }).eq("user_id", user.id);
  if (error) return json({ error: "Saved to Files, but not linked to your EIN. Try again." }, 502);
  return json({ ein: done.record, letter: { url: stored.download_url, savedAt: now } });
}
