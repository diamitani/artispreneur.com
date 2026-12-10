import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ClockCounterClockwise, LockKey, Warning } from "@phosphor-icons/react/dist/ssr";
import { formatRelative, loadRecordForPage } from "@/lib/record-page";
import { createServiceClient } from "@/lib/supabase/server";
import { getLibraryContract, RIGHTS_LABELS } from "@/lib/contracts/library";
import { getArtistContract, listContractEvents, UPLOADED_TEMPLATE_ID, type ContractEventAction } from "@/lib/vault/contracts";
import { listFolders } from "@/lib/folders/store";
import AnalyzeContract from "@/components/contracts/AnalyzeContract";
import { asStoredAnalysis } from "@/lib/contracts/analysis";
import ContractSection from "@/components/library/ContractSection";
import ContractSteps from "@/components/contracts/ContractSteps";
import RiskFlags from "@/components/contracts/RiskFlags";
import { reviewContractText } from "@/lib/contracts/review";
import { Notice } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";
import ContractViewer from "@/components/vault/ContractViewer";

export const metadata: Metadata = {
  title: "Contract",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const EVENT_LABELS: Record<ContractEventAction, string> = {
  created: "Created",
  edited: "Edited",
  status_changed: "Status changed",
  ai_drafted: "Artie drafted",
  downloaded: "Downloaded",
  signed_uploaded: "Signed copy uploaded",
  signed_downloaded: "Signed copy opened",
  signed_removed: "Signed copy removed",
};

const DOT: Record<string, string> = { red: "bg-brand", yellow: "bg-gold", green: "bg-success" };

export default async function ContractPage({ params, searchParams }: { params: { id: string }; searchParams: { new?: string; uploaded?: string; ai?: string } }) {
  const { userId } = await loadRecordForPage();
  if (!userId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Notice tone="warn">Sign in to see this contract.</Notice>
      </div>
    );
  }
  const sb = createServiceClient();
  const contract = await getArtistContract(sb, userId, params.id);
  if (!contract) notFound();
  const [events, { folders, ready: foldersReady }] = await Promise.all([
    listContractEvents(sb, userId, contract.id),
    listFolders(sb, userId, "contracts"),
  ]);
  const uploaded = contract.templateId === UPLOADED_TEMPLATE_ID;
  const template = getLibraryContract(contract.templateId);
  const openBlanks = uploaded ? 0 : (contract.body.match(/_{4,}|\[[A-Z][A-Z0-9 /,&'-]{1,40}\]|\[TO CONFIRM[^\]]*\]/g) ?? []).length;
  const section = folders.find((f) => f.id === contract.folderId) ?? null;
  // The Contract Agent's Green / Yellow / Red scan, run on this contract's actual text (as edited).
  const scan = uploaded ? null : reviewContractText(contract.body);
  const generated = contract.inputs.generated === true;
  // Problems the draft checker found when the AI drafted this (numbers or names not in the artist's facts).
  const draftWarnings = generated && Array.isArray(contract.inputs.warnings) ? (contract.inputs.warnings as unknown[]).filter((w): w is string => typeof w === "string") : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href={section ? `/app/contracts/all?folder=${section.id}` : "/app/contracts/all"}
        className="ap-no-print inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> {section ? section.name : "All contracts"}
      </Link>
      <header className="ap-no-print">
        <p className="ap-eyebrow">Contracts · {uploaded ? "Uploaded document" : "Contract"}</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink">{contract.title}</h1>
        <p className="mt-1 text-sm text-ink-soft">
          {uploaded ? "Uploaded document" : template?.title ?? "Contract"}
          {contract.counterpartyName ? ` · with ${contract.counterpartyName}` : ""} · updated {formatRelative(contract.updatedAt)}
        </p>
      </header>

      {searchParams.uploaded && (
        <Notice>Added. The file is stored privately. Use the Section menu to file it, and change its status as things move along.</Notice>
      )}
      {searchParams.ai && (
        <Notice>
          Artie drafted this from what you described{generated && contract.inputs.sourceDocument ? " and your attached document" : ""}. It’s a draft: read every line, fill anything marked [TO CONFIRM], then mark it Final.
          {openBlanks > 0 && ` ${openBlanks} item${openBlanks === 1 ? "" : "s"} still need you.`}
        </Notice>
      )}
      {draftWarnings.length > 0 && (
        <Notice tone="warn">
          <span className="font-semibold">Check before you use this draft.</span> The checker found things in it that you didn’t supply:
          <ul className="mt-1 list-disc pl-5">{draftWarnings.map((w) => <li key={w}>{w}</li>)}</ul>
          Fix them in the text, or replace them with [TO CONFIRM].
        </Notice>
      )}
      {searchParams.new && (
        <Notice>
          Your contract is ready and saved as a draft. Read it through, fill anything still blank, then mark it Final.
          {openBlanks > 0 && ` ${openBlanks} blank${openBlanks === 1 ? "" : "s"} left: edit them by hand, or press “Draft with Artie”.`}
        </Notice>
      )}

      <ContractSteps status={contract.status} />

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-6">
          <ContractViewer id={contract.id} status={contract.status} body={contract.body} signedFileName={contract.signedFileName} uploaded={uploaded} />
          <AnalyzeContract contractId={contract.id} initial={asStoredAnalysis(contract.inputs.analysis)} uploaded={uploaded} />
        </div>

        <aside className="ap-no-print space-y-4 lg:sticky lg:top-20 lg:self-start">
          {foldersReady && folders.length > 0 && (
            <div className="ap-card p-5">
              <ContractSection contractId={contract.id} folderId={section?.id ?? null} sections={folders.map((f) => ({ id: f.id, name: f.name }))} />
            </div>
          )}

          {!uploaded && (
            <div className="ap-card p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">Blanks left</p>
              <p className="mt-1 font-display text-3xl font-bold text-ink">{openBlanks}</p>
              <p className="mt-1 text-xs text-ink-soft">Underlines, [PLACEHOLDERS] and [TO CONFIRM] items still in the text.</p>
            </div>
          )}

          {scan && (
            <div className="ap-card p-5">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">Found in this text</p>
              <RiskFlags review={scan} compact />
            </div>
          )}

          {template && template.riskFlags.length > 0 && (
            <div className="ap-card p-5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                <Warning className="h-3.5 w-3.5" /> Check before signing
              </p>
              <ul className="mt-3 space-y-3">
                {template.riskFlags.map((f) => (
                  <li key={f.text} className="flex gap-2.5 text-sm text-ink">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[f.severity]}`} aria-hidden />
                    <span>
                      <span className="sr-only">{f.severity} flag: </span>
                      {f.text.charAt(0).toUpperCase() + f.text.slice(1)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {template.rightsAffected.map((r) => (
                  <span key={r} className="rounded-full border border-line bg-muted px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
                    {RIGHTS_LABELS[r] ?? r}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="ap-card p-5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
              <ClockCounterClockwise className="h-3.5 w-3.5" /> History
            </p>
            {events.length ? (
              <ol className="mt-3 space-y-2">
                {events.slice(0, 12).map((e, i) => (
                  <li key={`${e.createdAt}-${i}`} className="text-sm">
                    <span className="font-semibold text-ink">{EVENT_LABELS[e.action] ?? e.action}</span>
                    <span className="text-ink-faint"> · {formatRelative(e.createdAt)}</span>
                    {e.detail && e.action === "status_changed" && <span className="block text-xs text-ink-soft">{e.detail}</span>}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-ink-soft">No activity yet. Views, edits and signatures will be listed here.</p>
            )}
          </div>

          <p className="flex items-start gap-2 px-1 text-xs text-ink-faint">
            <LockKey className="mt-0.5 h-4 w-4 shrink-0" /> Private to you. Every view of the signed copy, download and edit is logged above.
          </p>
          {uploaded ? (
            <ButtonLink href="/app/contracts/new" variant="ghost" size="sm" className="w-full">
              Start a contract from a template
            </ButtonLink>
          ) : template ? (
            <ButtonLink href={`/app/contracts/new?template=${contract.templateId}`} variant="ghost" size="sm" className="w-full">
              Start another {template.title}
            </ButtonLink>
          ) : (
            <ButtonLink href="/app/contracts/new" variant="ghost" size="sm" className="w-full">
              Start another contract
            </ButtonLink>
          )}
        </aside>
      </div>
    </div>
  );
}
