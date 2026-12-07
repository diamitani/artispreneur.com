import { NextRequest, NextResponse } from "next/server";
import { getTier } from "@/lib/entitlements";
import { requireVaultUser, MIGRATION_NOTICE } from "@/lib/vault/api";
import { listTrackOptions, loadBusinessIdentity, logContractEvent } from "@/lib/vault/contracts";
import { FOLDERS_MIGRATION_NOTICE, folderBelongsTo } from "@/lib/folders/store";
import { UUID_RE } from "@/lib/folders/shared";
import { ContractAiUnavailable, PROMPT_MAX_CHARS, contractAiConfigured, draftContractFromPrompt, gatewayRunner } from "@/lib/contracts/agent";
import { DocumentError, readDocumentText } from "@/lib/contracts/document";
import { identityWithRecordDefaults, emptyIdentity } from "@/lib/contracts/prefill";
import { loadRecordForPage } from "@/lib/record-page";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * Draft a contract from a plain-language request (/pal format), optionally
 * grounded in a document the artist attaches (a term sheet, an email thread,
 * a photo of a deal sheet). Multipart fields: prompt (required), file,
 * trackId, folderId. The result is saved as a DRAFT with its checks; nothing
 * is sent or signed.
 */
export async function POST(req: NextRequest) {
  const auth = await requireVaultUser("vault-contracts-ai");
  if ("error" in auth) return auth.error;
  if (!contractAiConfigured()) {
    return NextResponse.json({ error: "AI drafting isn't configured here. You can still start from a template." }, { status: 503 });
  }

  const form = await req.formData().catch(() => null);
  const text = (key: string, max: number) => {
    const v = form?.get(key);
    return typeof v === "string" ? v.trim().slice(0, max) : "";
  };
  const prompt = text("prompt", PROMPT_MAX_CHARS + 1);
  if (prompt.length < 15) return NextResponse.json({ error: "Describe the deal in a sentence or two: who it's with and what it covers." }, { status: 422 });
  if (prompt.length > PROMPT_MAX_CHARS) return NextResponse.json({ error: `Keep the description under ${PROMPT_MAX_CHARS} characters.` }, { status: 422 });

  const rawFolder = text("folderId", 40);
  const folderId = UUID_RE.test(rawFolder) ? rawFolder : null;
  if (folderId && !(await folderBelongsTo(auth.sb, auth.user.id, "contracts", folderId))) {
    return NextResponse.json({ error: "That section doesn't exist." }, { status: 404 });
  }

  let doc: Awaited<ReturnType<typeof readDocumentText>> | null = null;
  const file = form?.get("file");
  if (file && typeof file !== "string" && file.size > 0) {
    try {
      doc = await readDocumentText(file);
    } catch (err) {
      if (err instanceof DocumentError) return NextResponse.json({ error: err.message }, { status: err.status });
      return NextResponse.json({ error: "Couldn't read that file." }, { status: 422 });
    }
  }

  // The artist's own facts: business details on file, plus the song they pick.
  const { record, email } = await loadRecordForPage();
  const loaded = await loadBusinessIdentity(auth.sb, auth.user.id);
  const identity = identityWithRecordDefaults(loaded.identity ?? emptyIdentity(), {
    artistName: record?.artistName,
    city: record?.profile?.city,
    email,
  });
  const trackId = text("trackId", 40);
  const tracks = trackId && UUID_RE.test(trackId) ? (await listTrackOptions(auth.sb, auth.user.id)).filter((t) => t.id === trackId) : [];

  let drafted;
  try {
    const runner = await gatewayRunner({ freeFirst: (await getTier(auth.sb, auth.user.id)) === "free" });
    drafted = await draftContractFromPrompt(runner, {
      userId: auth.user.id,
      prompt,
      documentText: doc?.text,
      documentName: doc?.name,
      facts: { identity, tracks: tracks.map((t) => ({ title: t.title, isrc: t.isrc })), today: new Date().toISOString().slice(0, 10) },
    });
  } catch (err) {
    if (err instanceof ContractAiUnavailable) return NextResponse.json({ error: err.message }, { status: 503 });
    const msg = err instanceof Error ? err.message : "";
    if (msg === "draft_too_short") return NextResponse.json({ error: "The AI draft came back too short to use. Add a few more details and try again." }, { status: 502 });
    return NextResponse.json({ error: "Artie couldn't draft right now. Nothing was saved. Try again in a minute, or start from a template." }, { status: 502 });
  }

  const { data, error } = await auth.sb
    .from("artist_contracts")
    .insert({
      user_id: auth.user.id,
      template_id: drafted.templateId ?? "custom",
      title: drafted.title,
      status: "draft",
      counterparty_name: drafted.counterparty,
      track_id: tracks[0]?.id ?? null,
      inputs: {
        generated: true,
        prompt,
        sourceDocument: doc ? { name: doc.name, read: doc.source } : null,
        pal: { goal: drafted.manifest.goal, criteria: drafted.manifest.completionCriteria, allowedTools: drafted.manifest.allowedTools, maxSteps: drafted.manifest.maxSteps },
        checks: drafted.checks,
        warnings: drafted.warnings,
        model: drafted.model,
      },
      body: drafted.markdown,
      ...(folderId ? { folder_id: folderId } : {}),
    })
    .select("id")
    .single();
  if (error || !data) return NextResponse.json({ error: folderId ? FOLDERS_MIGRATION_NOTICE : MIGRATION_NOTICE }, { status: 503 });

  await logContractEvent(auth.sb, auth.user.id, data.id as string, "ai_drafted", `From a prompt${doc ? ` + ${doc.name}` : ""}; ${drafted.model}`);
  return NextResponse.json(
    { id: data.id, warnings: drafted.warnings, openBlanks: drafted.openBlanks, templateId: drafted.templateId },
    { status: 201 },
  );
}
