import { NextRequest, NextResponse } from "next/server";
import { getLibraryContract } from "@/lib/contracts/library";
import { buildContractDocument, SPLIT_CONTRACTS, type SplitRow } from "@/lib/contracts/prefill";
import { CreateContractSchema, MIGRATION_NOTICE, requireVaultUser } from "@/lib/vault/api";
import { listArtistContracts, listTrackOptions, logContractEvent, saveBusinessIdentity } from "@/lib/vault/contracts";
import { folderBelongsTo } from "@/lib/folders/store";

export const runtime = "nodejs";

/** List the signed-in artist's contracts (no bodies). */
export async function GET() {
  const auth = await requireVaultUser();
  if ("error" in auth) return auth.error;
  const { contracts, ready } = await listArtistContracts(auth.sb, auth.user.id);
  if (!ready) return NextResponse.json({ contracts: [], ready, error: MIGRATION_NOTICE }, { status: 503 });
  return NextResponse.json({ contracts, ready });
}

/** Create a contract from a library template, pre-filled from the Vault. */
export async function POST(req: NextRequest) {
  const auth = await requireVaultUser("vault-contracts");
  if ("error" in auth) return auth.error;
  const parsed = CreateContractSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the form and try again." }, { status: 422 });
  }
  const input = parsed.data;
  const template = getLibraryContract(input.templateId);
  if (!template) return NextResponse.json({ error: "That contract template doesn't exist." }, { status: 404 });

  // Splits come from the artist's own catalog on the server, never from the browser.
  let splits: SplitRow[] = [];
  const terms = { ...input.terms };
  let trackId: string | null = null;
  if (input.trackId) {
    const track = (await listTrackOptions(auth.sb, auth.user.id)).find((t) => t.id === input.trackId);
    if (!track) return NextResponse.json({ error: "That track isn't in your catalog." }, { status: 404 });
    trackId = track.id;
    if (!terms.workTitle) terms.workTitle = track.title;
    if (!terms.isrc && track.isrc) terms.isrc = track.isrc;
    if (input.includeSplits || SPLIT_CONTRACTS.has(template.id)) splits = track.splits;
  }

  const draft = buildContractDocument(template, {
    yourSide: input.yourSide,
    you: input.you,
    counterparty: input.counterparty,
    terms,
    answers: input.answers,
    splits,
  });

  // Filing it in a section is optional, but the section must be this artist's own.
  const folderId = input.folderId ?? null;
  if (folderId && !(await folderBelongsTo(auth.sb, auth.user.id, "contracts", folderId))) {
    return NextResponse.json({ error: "That section doesn't exist." }, { status: 404 });
  }

  const counterpartyName = input.counterparty.company || input.counterparty.name || null;
  const { data, error } = await auth.sb
    .from("artist_contracts")
    .insert({
      user_id: auth.user.id,
      template_id: template.id,
      title: counterpartyName ? `${template.title} with ${counterpartyName}`.slice(0, 200) : template.title,
      status: "draft",
      counterparty_name: counterpartyName,
      track_id: trackId,
      inputs: { yourSide: input.yourSide, you: input.you, counterparty: input.counterparty, terms, answers: input.answers, splitCount: splits.length },
      body: draft.markdown,
      effective_date: terms.effectiveDate || null,
      ...(folderId ? { folder_id: folderId } : {}),
    })
    .select("id")
    .single();
  if (error || !data) return NextResponse.json({ error: MIGRATION_NOTICE }, { status: 503 });

  await logContractEvent(auth.sb, auth.user.id, data.id as string, "created", `${template.id}; ${draft.prefilledFromVault} values from the Vault`);
  if (input.saveIdentity) await saveBusinessIdentity(auth.sb, auth.user.id, input.you);

  return NextResponse.json(
    { id: data.id, warnings: draft.warnings, openBlanks: draft.openBlanks, prefilledFromVault: draft.prefilledFromVault },
    { status: 201 },
  );
}
