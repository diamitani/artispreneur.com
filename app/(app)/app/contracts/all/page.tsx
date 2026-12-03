import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus, LockKey, Signature } from "@phosphor-icons/react/dist/ssr";
import { loadRecordForPage } from "@/lib/record-page";
import { createServiceClient } from "@/lib/supabase/server";
import { getLibraryContract } from "@/lib/contracts/library";
import { listArtistContracts, STATUS_LABELS, type ContractStatus } from "@/lib/vault/contracts";
import { MIGRATION_NOTICE } from "@/lib/vault/api";
import { FOLDERS_MIGRATION_NOTICE, listFolders } from "@/lib/folders/store";
import { matchesFolder, parseFolderFilter } from "@/lib/folders/shared";
import { EmptyState, Notice, PageHeader } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";
import { AddBoxLink, BoxGrid, sectionNameFor } from "@/components/library/boxes";
import ContractBox from "@/components/library/ContractBox";
import { SectionHeaderActions } from "@/components/library/SectionActions";
import { UploadContractLauncher } from "@/components/library/UploadContract";
import { ContractSendsPanel } from "@/components/vault/ContractSendsPanel";
import { listContractSends } from "@/lib/contracts/sends";
import { isESignConfigured } from "@/lib/contracts/provider";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "All contracts",
  description: "Every contract you've made or uploaded, filtered by status or section.",
};

export const dynamic = "force-dynamic";

const QUICK_STARTS = ["split-sheet", "non-exclusive-beat-license-agreement", "producer-composer-agreement", "venue-performance-agreement"];

function chipClass(on: boolean) {
  return cn(
    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors",
    on ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-soft hover:border-ink hover:text-ink",
  );
}

export default async function AllContractsPage({ searchParams }: { searchParams: { status?: string; folder?: string } }) {
  const { userId } = await loadRecordForPage();
  const sb = userId ? createServiceClient() : null;
  const [{ contracts, ready }, { folders, ready: foldersReady }, { sends }] =
    sb && userId
      ? await Promise.all([listArtistContracts(sb, userId), listFolders(sb, userId, "contracts"), listContractSends(userId)])
      : [{ contracts: [], ready: false }, { folders: [], ready: false }, { sends: [] }];

  const status = (Object.keys(STATUS_LABELS) as ContractStatus[]).find((s) => s === searchParams.status) ?? null;
  // A section that was deleted (or never existed) falls back to showing everything.
  const requested = parseFolderFilter(searchParams.folder);
  const filter = requested.kind === "folder" && !folders.some((f) => f.id === requested.id) ? ({ kind: "all" } as const) : requested;
  const section = filter.kind === "folder" ? folders.find((f) => f.id === filter.id) ?? null : null;

  const inFolder = contracts.filter((c) => matchesFolder(c.folderId, filter));
  const visible = inFolder.filter((c) => (status ? c.status === status : c.status !== "archived"));
  const counts = inFolder.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.status]: (acc[c.status] ?? 0) + 1 }), {});

  const href = (next: { status?: string | null; folder?: string | null }) => {
    const q = new URLSearchParams();
    const s = next.status === undefined ? status : next.status;
    const f = next.folder === undefined ? searchParams.folder : next.folder;
    if (s) q.set("status", s);
    if (f) q.set("folder", f);
    const qs = q.toString();
    return qs ? `/app/contracts/all?${qs}` : "/app/contracts/all";
  };
  const sectionOptions = folders.map((f) => ({ id: f.id, name: f.name }));
  const newHref = section ? `/app/contracts/new?folder=${section.id}` : "/app/contracts/new";
  const heading = section ? section.name : filter.kind === "unfiled" ? "Unfiled contracts" : "All contracts";

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow={section ? "Contracts · Section" : "Contracts"}
        title={heading}
        description={
          section
            ? "Contracts in this section. New ones you make or upload from here are filed in it automatically."
            : "Every contract you’ve made or uploaded. Filter by status or section."
        }
        actions={
          <>
            {section && <SectionHeaderActions id={section.id} name={section.name} color={section.color} noun="contracts" backHref="/app/contracts" />}
            <ButtonLink href={newHref}>
              <FilePlus className="h-4 w-4" /> New contract
            </ButtonLink>
          </>
        }
      />

      {userId && !ready && <Notice tone="warn">{MIGRATION_NOTICE}</Notice>}
      {userId && ready && !foldersReady && <Notice tone="warn">{FOLDERS_MIGRATION_NOTICE}</Notice>}

      {folders.length > 0 && (
        <nav className="flex flex-wrap gap-2" aria-label="Filter by section">
          <Link href={href({ folder: null })} aria-current={filter.kind === "all" ? "page" : undefined} className={chipClass(filter.kind === "all")}>
            All sections
          </Link>
          {folders.map((f) => (
            <Link key={f.id} href={href({ folder: f.id })} aria-current={section?.id === f.id ? "page" : undefined} className={chipClass(section?.id === f.id)}>
              {f.name}
            </Link>
          ))}
          <Link href={href({ folder: "unfiled" })} aria-current={filter.kind === "unfiled" ? "page" : undefined} className={chipClass(filter.kind === "unfiled")}>
            Unfiled
          </Link>
        </nav>
      )}

      {inFolder.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {[{ id: null, label: "Active" }, ...(Object.keys(STATUS_LABELS) as ContractStatus[]).map((s) => ({ id: s, label: STATUS_LABELS[s] }))].map((f) => {
            const on = f.id === status;
            const n = f.id ? counts[f.id] ?? 0 : inFolder.filter((c) => c.status !== "archived").length;
            return (
              <Link key={f.label} href={href({ status: f.id })} aria-current={on ? "page" : undefined} className={chipClass(on)}>
                {f.label} <span className="text-xs opacity-70">{n}</span>
              </Link>
            );
          })}
        </div>
      )}

      {visible.length === 0 ? (
        <>
          <EmptyState
            icon={<Signature className="h-6 w-6" />}
            title={inFolder.length ? "Nothing here" : section ? "This section is empty" : "No contracts yet"}
            description={
              inFolder.length
                ? "No contracts with this status."
                : section
                  ? "Make a contract or upload one and it will be filed here."
                  : "Start with a split sheet. Pick a song from your catalog and every collaborator’s split fills in for you."
            }
            action={
              !inFolder.length && (
                <div className="flex flex-wrap justify-center gap-2">
                  {QUICK_STARTS.map((id) => {
                    const t = getLibraryContract(id);
                    return t ? (
                      <ButtonLink
                        key={id}
                        href={`/app/contracts/new?template=${id}${section ? `&folder=${section.id}` : ""}`}
                        variant={id === "split-sheet" ? "primary" : "secondary"}
                        size="sm"
                      >
                        {t.title}
                      </ButtonLink>
                    ) : null;
                  })}
                </div>
              )
            }
          />
          {!inFolder.length && ready && (
            <div className="mx-auto max-w-xs">
              <UploadContractLauncher sections={sectionOptions} defaultFolderId={section?.id} />
            </div>
          )}
        </>
      ) : (
        <BoxGrid>
          <AddBoxLink href={newHref} icon={FilePlus} title="New contract" body={section ? `Filed in ${section.name}` : "Pick a template"} />
          <UploadContractLauncher sections={sectionOptions} defaultFolderId={section?.id} />
          {visible.map((c) => (
            <ContractBox key={c.id} contract={c} sectionName={sectionNameFor(c.folderId, folders)} />
          ))}
        </BoxGrid>
      )}

      {userId && !section && filter.kind === "all" && <ContractSendsPanel sends={sends} sendingAvailable={isESignConfigured()} />}

      <p className="flex items-start gap-2 text-sm text-ink-soft">
        <LockKey className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
        Only you can see these. Contracts are stored privately and never added to agent chats unless you press “Draft with Artie”.
      </p>
    </div>
  );
}
