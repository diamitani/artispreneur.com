import Link from "next/link";
import { FileArrowUp, FolderSimple, Signature } from "@phosphor-icons/react/dist/ssr";
import { formatRelative } from "@/lib/record-page";
import { getLibraryContract } from "@/lib/contracts/library";
import { STATUS_LABELS, UPLOADED_TEMPLATE_ID, type ContractListRow, type ContractStatus } from "@/lib/vault/contracts";
import { Badge, type BadgeTone } from "@/components/ui/primitives";

export const STATUS_TONES: Record<ContractStatus, BadgeTone> = {
  draft: "neutral",
  final: "gold",
  sent: "dark",
  signed: "green",
  archived: "neutral",
};

/** One contract as a big box: what it is, who it's with, where it stands. */
export default function ContractBox({ contract: c, sectionName }: { contract: ContractListRow; sectionName?: string | null }) {
  const uploaded = c.templateId === UPLOADED_TEMPLATE_ID;
  const kind = uploaded ? "Uploaded document" : getLibraryContract(c.templateId)?.title ?? "Contract";
  const Icon = uploaded ? FileArrowUp : Signature;
  return (
    <Link href={`/app/contracts/${c.id}`} className="ap-card ap-card-interactive flex min-h-[11rem] flex-col justify-between gap-4 p-5">
      <span className="flex items-start justify-between gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted text-brand">
          <Icon className="h-5 w-5" />
        </span>
        <Badge tone={STATUS_TONES[c.status]}>{STATUS_LABELS[c.status]}</Badge>
      </span>
      <span className="min-w-0">
        <span className="line-clamp-2 block break-words font-display text-lg font-bold leading-snug text-ink">{c.title}</span>
        <span className="mt-1 block truncate text-sm text-ink-soft">
          {kind}
          {c.counterpartyName ? ` · with ${c.counterpartyName}` : ""}
        </span>
      </span>
      <span className="flex items-center justify-between gap-2 text-xs text-ink-faint">
        <span className="inline-flex min-w-0 items-center gap-1">
          {sectionName ? (
            <>
              <FolderSimple className="h-3.5 w-3.5 shrink-0" weight="fill" />
              <span className="truncate">{sectionName}</span>
            </>
          ) : (
            <span>Unfiled</span>
          )}
        </span>
        <span className="shrink-0">{formatRelative(c.updatedAt)}</span>
      </span>
    </Link>
  );
}
