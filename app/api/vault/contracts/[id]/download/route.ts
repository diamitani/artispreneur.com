import { NextRequest, NextResponse } from "next/server";
import { requireVaultUser } from "@/lib/vault/api";
import { getArtistContract, logContractEvent, UPLOADED_TEMPLATE_ID } from "@/lib/vault/contracts";

export const runtime = "nodejs";

function fileSlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "contract";
}

/** Download the contract as a Markdown file (opens in Word, Google Docs, Notion). */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireVaultUser("vault-contracts");
  if ("error" in auth) return auth.error;
  const contract = await getArtistContract(auth.sb, auth.user.id, params.id);
  if (!contract) return NextResponse.json({ error: "Contract not found." }, { status: 404 });
  if (contract.templateId === UPLOADED_TEMPLATE_ID) {
    return NextResponse.json({ error: "This is an uploaded document. Use “View document” to open the file." }, { status: 422 });
  }
  await logContractEvent(auth.sb, auth.user.id, contract.id, "downloaded", "Markdown");
  return new NextResponse(contract.body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileSlug(contract.title)}.md"`,
      "Cache-Control": "private, no-store",
    },
  });
}
