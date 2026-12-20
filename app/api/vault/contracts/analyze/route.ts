import { NextRequest, NextResponse } from "next/server";
import { getTier } from "@/lib/entitlements";
import { requireVaultUser } from "@/lib/vault/api";
import { CONTRACTS_BUCKET, UPLOADED_TEMPLATE_ID, getArtistContract } from "@/lib/vault/contracts";
import { ContractAiUnavailable, analyzeContractText, contractAiConfigured, gatewayRunner } from "@/lib/contracts/agent";
import { DocumentError, readDocumentText } from "@/lib/contracts/document";
import { UUID_RE } from "@/lib/folders/shared";
import type { ContractAnalysis } from "@/lib/contracts/analysis";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_PASTE_CHARS = 200_000;

/**
 * Analyze a contract with AI. One of:
 *   - multipart `file`: a PDF, Word, text file or photo/scan (read in memory, not stored)
 *   - JSON / form `text`: pasted contract text
 *   - JSON / form `contractId`: one of the artist's own contracts (its text, or
 *     for an uploaded document its file); the analysis is saved on the contract.
 * Every quote and amount in the result is checked against the contract text.
 */
export async function POST(req: NextRequest) {
  const auth = await requireVaultUser("vault-contracts-ai");
  if ("error" in auth) return auth.error;
  if (!contractAiConfigured()) {
    return NextResponse.json({ error: "AI analysis isn't configured here. The instant check still works." }, { status: 503 });
  }

  let text = "";
  let source: ContractAnalysis["source"] = "pasted";
  let contractId: string | null = null;

  const isForm = (req.headers.get("content-type") ?? "").includes("multipart/form-data");
  const form = isForm ? await req.formData().catch(() => null) : null;
  const json = !isForm ? ((await req.json().catch(() => null)) as { text?: unknown; contractId?: unknown } | null) : null;
  const field = (k: string) => {
    const v = form ? form.get(k) : json?.[k as "text" | "contractId"];
    return typeof v === "string" ? v : "";
  };

  const file = form?.get("file");
  const rawId = field("contractId");
  if (file && typeof file !== "string" && file.size > 0) {
    try {
      const doc = await readDocumentText(file);
      text = doc.text;
      source = doc.source;
    } catch (err) {
      if (err instanceof DocumentError) return NextResponse.json({ error: err.message }, { status: err.status });
      return NextResponse.json({ error: "Couldn't read that file." }, { status: 422 });
    }
  } else if (rawId) {
    if (!UUID_RE.test(rawId)) return NextResponse.json({ error: "Contract not found." }, { status: 404 });
    const contract = await getArtistContract(auth.sb, auth.user.id, rawId);
    if (!contract) return NextResponse.json({ error: "Contract not found." }, { status: 404 });
    contractId = contract.id;
    if (contract.templateId === UPLOADED_TEMPLATE_ID) {
      const path = await auth.sb.from("artist_contracts").select("signed_file_path,signed_file_name").eq("user_id", auth.user.id).eq("id", contract.id).maybeSingle();
      const filePath = path.data?.signed_file_path as string | undefined;
      if (!filePath) return NextResponse.json({ error: "This record has no file to read." }, { status: 404 });
      const blob = await auth.sb.storage.from(CONTRACTS_BUCKET).download(filePath);
      if (blob.error || !blob.data) return NextResponse.json({ error: "Couldn't open the stored file. Try again." }, { status: 502 });
      try {
        const doc = await readDocumentText({
          name: (path.data?.signed_file_name as string) || "contract.pdf",
          type: blob.data.type,
          size: blob.data.size,
          arrayBuffer: () => blob.data!.arrayBuffer(),
        });
        text = doc.text;
        source = doc.source;
      } catch (err) {
        if (err instanceof DocumentError) return NextResponse.json({ error: err.message }, { status: err.status });
        return NextResponse.json({ error: "Couldn't read the stored file." }, { status: 422 });
      }
    } else {
      text = contract.body;
      source = "contract";
    }
  } else {
    text = field("text").slice(0, MAX_PASTE_CHARS);
  }

  if (text.trim().split(/\s+/).length < 30) {
    return NextResponse.json({ error: "There isn't enough text to analyze. Paste or upload the whole agreement." }, { status: 422 });
  }

  try {
    const runner = await gatewayRunner({ freeFirst: (await getTier(auth.sb, auth.user.id)) === "free" });
    const analysis = await analyzeContractText(runner, text, { source });
    if (contractId) {
      // Keep the analysis with the contract, next to its inputs.
      const current = await getArtistContract(auth.sb, auth.user.id, contractId);
      if (current) {
        await auth.sb
          .from("artist_contracts")
          .update({ inputs: { ...current.inputs, analysis } })
          .eq("user_id", auth.user.id)
          .eq("id", contractId);
      }
    }
    return NextResponse.json({ analysis });
  } catch (err) {
    if (err instanceof ContractAiUnavailable) return NextResponse.json({ error: err.message }, { status: 503 });
    return NextResponse.json({ error: "Artie couldn't analyze that right now. Nothing was saved. Try again in a minute." }, { status: 502 });
  }
}
