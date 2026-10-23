import type { Metadata } from "next";
import Link from "next/link";
import { FileArrowUp, LockKey, Signature } from "@phosphor-icons/react/dist/ssr";
import { formatRelative, loadRecordForPage } from "@/lib/record-page";
import { createServiceClient } from "@/lib/supabase/server";
import { getLibraryContract, CONTRACT_COUNT } from "@/lib/contracts/library";
import { listArtistContracts, STATUS_LABELS, type ContractStatus } from "@/lib/vault/contracts";
import { MIGRATION_NOTICE } from "@/lib/vault/api";
import { getSection } from "@/lib/ia";
import { Badge, EmptyState, Notice, PageHeader, SubNav, type BadgeTone } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";
import { ContractSendsPanel } from "@/components/vault/ContractSendsPanel";
import { listContractSends } from "@/lib/contracts/sends";
import { isESignConfigured } from "@/lib/contracts/provider";

export const metadata: Metadata = {
  title: "Contracts · The Artist Vault",
  description: "Your private music contracts: split sheets, producer agreements, licenses and more, pre-filled from your artist record.",
};

export const dynamic = "force-dynamic";

const STATUS_TONES: Record<ContractStatus, BadgeTone> = {
  draft: "neutral",
  final: "gold",
  sent: "dark",
  signed: "green",
  archived: "neutral",
};

const QUICK_STARTS = ["split-sheet", "non-exclusive-beat-license-agreement", "producer-composer-agreement", "venue-performance-agreement"];

export default async function ContractsPage({ searchParams }: { searchParams: { status?: string } }) {
  const { userId } = await loadRecordForPage();
  const section = getSection("vault");
  const { contracts, ready } = userId ? await listArtistContracts(createServiceClient(), userId) : { contracts: [], ready: false };
  const { sends } = userId ? await listContractSends(userId) : { sends: [] };
  const filter = (Object.keys(STATUS_LABELS) as ContractStatus[]).find((s) => s === searchParams.status) ?? null;
  const visible = contracts.filter((c) => (filter ? c.status === filter : c.status !== "archived"));
  const counts = contracts.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.status]: (acc[c.status] ?? 0) + 1 }), {});

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="The Artist Vault"
        title="Contracts"
        description={`${CONTRACT_COUNT} music-business agreements, pre-filled from your Vault. Private to you, with a full history of every change.`}
        actions={
          <ButtonLink href="/app/vault/contracts/new">
            <Signature className="h-4 w-4" /> New contract
          </ButtonLink>
        }
      />
      <SubNav label="Vault pages" active="/app/vault/contracts" items={section.links.map((l) => ({ href: l.href, label: l.label }))} />

      {userId && !ready && <Notice tone="warn">{MIGRATION_NOTICE}</Notice>}

      {contracts.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {[{ id: null, label: "Active" }, ...(Object.keys(STATUS_LABELS) as ContractStatus[]).map((s) => ({ id: s, label: STATUS_LABELS[s] }))].map((f) => {
            const on = f.id === filter;
            const n = f.id ? counts[f.id] ?? 0 : contracts.filter((c) => c.status !== "archived").length;
            return (
              <Link
                key={f.label}
                href={f.id ? `/app/vault/contracts?status=${f.id}` : "/app/vault/contracts"}
                aria-current={on ? "page" : undefined}
                className={
                  on
                    ? "inline-flex h-9 items-center gap-1.5 rounded-full border border-ink bg-ink px-3.5 text-sm font-semibold text-white"
                    : "inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-sm font-semibold text-ink-soft hover:border-ink hover:text-ink"
                }
              >
                {f.label} <span className="text-xs opacity-70">{n}</span>
              </Link>
            );
          })}
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState
          icon={<Signature className="h-6 w-6" />}
          title={contracts.length ? "Nothing here" : "No contracts yet"}
          description={
            contracts.length
              ? "No contracts with this status."
              : "Start with a split sheet. Pick a song from your catalog and every collaborator’s split fills in for you."
          }
          action={
            !contracts.length && (
              <div className="flex flex-wrap justify-center gap-2">
                {QUICK_STARTS.map((id) => {
                  const t = getLibraryContract(id);
                  return t ? (
                    <ButtonLink key={id} href={`/app/vault/contracts/new?template=${id}`} variant={id === "split-sheet" ? "primary" : "secondary"} size="sm">
                      {t.title}
                    </ButtonLink>
                  ) : null;
                })}
              </div>
            )
          }
        />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-ap border border-line bg-card">
          {visible.map((c) => (
            <li key={c.id}>
              <Link href={`/app/vault/contracts/${c.id}`} className="flex flex-col gap-1 px-4 py-4 hover:bg-muted sm:flex-row sm:items-center sm:gap-4">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink">{c.title}</span>
                  <span className="block truncate text-sm text-ink-faint">
                    {getLibraryContract(c.templateId)?.title ?? "Contract"}
                    {c.counterpartyName ? ` · with ${c.counterpartyName}` : ""}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  {c.hasSignedCopy && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                      <FileArrowUp className="h-4 w-4" /> Signed copy
                    </span>
                  )}
                  <Badge tone={STATUS_TONES[c.status]}>{STATUS_LABELS[c.status]}</Badge>
                  <span className="w-20 text-right text-xs text-ink-faint">{formatRelative(c.updatedAt)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {userId && <ContractSendsPanel sends={sends} sendingAvailable={isESignConfigured()} />}

      <p className="flex items-start gap-2 text-sm text-ink-soft">
        <LockKey className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
        Only you can see these. Contracts are stored privately and never added to agent chats unless you press “Draft with Artie”.
      </p>
    </div>
  );
}
