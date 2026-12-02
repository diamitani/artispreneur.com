import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus, FileText, LockKey, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { loadRecordForPage } from "@/lib/record-page";
import { createServiceClient } from "@/lib/supabase/server";
import { CONTRACT_COUNT } from "@/lib/contracts/library";
import { listArtistContracts, STATUS_LABELS, type ContractStatus } from "@/lib/vault/contracts";
import { MIGRATION_NOTICE } from "@/lib/vault/api";
import { FOLDERS_MIGRATION_NOTICE, listFolders } from "@/lib/folders/store";
import { countByFolder } from "@/lib/folders/shared";
import { Notice, PageHeader, SectionTitle, StatTile } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";
import { AddBoxLink, BoxGrid, SectionBox, sectionNameFor } from "@/components/library/boxes";
import ContractBox from "@/components/library/ContractBox";
import { NewSectionLauncher, SuggestedSections } from "@/components/library/NewSection";
import { UploadContractLauncher } from "@/components/library/UploadContract";

export const metadata: Metadata = {
  title: "Contracts",
  description: "Your music contracts in one place: made from templates or uploaded, kept in sections you set up.",
};

export const dynamic = "force-dynamic";

const STAT_STATUSES: ContractStatus[] = ["draft", "final", "sent", "signed"];

export default async function ContractsOverviewPage() {
  const { userId } = await loadRecordForPage();
  const sb = userId ? createServiceClient() : null;
  const [{ contracts, ready }, { folders, ready: foldersReady }] =
    sb && userId
      ? await Promise.all([listArtistContracts(sb, userId), listFolders(sb, userId, "contracts")])
      : [{ contracts: [], ready: false }, { folders: [], ready: false }];

  const active = contracts.filter((c) => c.status !== "archived");
  const counts = contracts.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.status]: (acc[c.status] ?? 0) + 1 }), {});
  const { byFolder, unfiled } = countByFolder(active, folders.map((f) => f.id));
  const recent = active.slice(0, 8);
  const sectionOptions = folders.map((f) => ({ id: f.id, name: f.name }));

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Contracts"
        title="Your contracts"
        description={`Make an agreement from ${CONTRACT_COUNT} music templates, or upload one you already have. Everything is private to you, with a history of every change.`}
        actions={
          <ButtonLink href="/app/contracts/new">
            <FilePlus className="h-4 w-4" /> New contract
          </ButtonLink>
        }
      />

      {!userId && <Notice tone="warn">Sign in to see your contracts.</Notice>}
      {userId && !ready && <Notice tone="warn">{MIGRATION_NOTICE}</Notice>}
      {userId && ready && !foldersReady && <Notice tone="warn">{FOLDERS_MIGRATION_NOTICE}</Notice>}

      {contracts.length > 0 && (
        <section aria-label="Contracts by status">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {STAT_STATUSES.map((s) => (
              <StatTile key={s} label={STATUS_LABELS[s]} value={counts[s] ?? 0} href={`/app/contracts/all?status=${s}`} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="add-heading">
        <SectionTitle title={<span id="add-heading">Add something</span>} />
        <BoxGrid>
          <AddBoxLink href="/app/contracts/new" icon={FilePlus} title="New contract" body="Pick a template. We fill in your details from your record." />
          <UploadContractLauncher sections={sectionOptions} />
          <AddBoxLink href="/app/contracts/review" icon={MagnifyingGlass} title="Review a contract" body="Someone sent you a deal? Paste it and see what to watch for." />
          {foldersReady && <NewSectionLauncher area="contracts" />}
        </BoxGrid>
      </section>

      <section aria-labelledby="how-heading" className="rounded-ap border border-line bg-card p-5 sm:p-6">
        <h2 id="how-heading" className="font-display text-lg font-bold text-ink">How it works</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Pick or upload", body: "Choose one of the templates, or upload a deal you already have." },
            { title: "Filled from your record", body: "Your legal name, company, PRO and song splits fill in. You answer only what’s missing." },
            { title: "Check the flags", body: "Red, yellow and green flags show what to push back on, in plain English." },
            { title: "Final, sent, signed", body: "Mark it final, send it, then upload the signed copy. File it in a section." },
          ].map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand font-display text-sm font-bold text-white">{i + 1}</span>
              <span>
                <span className="block text-sm font-semibold text-ink">{s.title}</span>
                <span className="mt-0.5 block text-sm text-ink-soft">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {foldersReady && (
        <section aria-labelledby="sections-heading">
          <SectionTitle title={<span id="sections-heading">Sections</span>} />
          {folders.length === 0 && (
            <div className="mb-4">
              <SuggestedSections area="contracts" existing={[]} />
            </div>
          )}
          {folders.length > 0 && (
            <BoxGrid>
              {folders.map((f) => (
                <SectionBox key={f.id} href={`/app/contracts/all?folder=${f.id}`} name={f.name} color={f.color} count={byFolder[f.id] ?? 0} noun="contract" />
              ))}
              {unfiled > 0 && (
                <SectionBox href="/app/contracts/all?folder=unfiled" name="Unfiled" color="slate" count={unfiled} noun="contract" />
              )}
              <SectionBox href="/app/contracts/all" name="All contracts" color="navy" count={active.length} noun="contract" icon={FileText} />
            </BoxGrid>
          )}
          {folders.length > 0 && folders.length < 5 && (
            <div className="mt-4">
              <SuggestedSections area="contracts" existing={folders.map((f) => f.name)} />
            </div>
          )}
        </section>
      )}

      {ready && (
        <section aria-labelledby="recent-heading">
          <SectionTitle
            title={<span id="recent-heading">Recent</span>}
            action={
              active.length > 0 ? (
                <Link href="/app/contracts/all" className="text-sm font-semibold text-brand hover:underline">
                  All contracts
                </Link>
              ) : undefined
            }
          />
          {recent.length === 0 ? (
            <p className="rounded-ap border border-dashed border-line bg-card px-5 py-8 text-center text-sm text-ink-soft">
              No contracts yet. Start with a split sheet, or upload an agreement you already have.
            </p>
          ) : (
            <BoxGrid>
              {recent.map((c) => (
                <ContractBox key={c.id} contract={c} sectionName={sectionNameFor(c.folderId, folders)} />
              ))}
            </BoxGrid>
          )}
        </section>
      )}

      <p className="flex items-start gap-2 text-sm text-ink-soft">
        <LockKey className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
        Only you can see these. Contracts are stored privately and never added to agent chats unless you press “Draft with Artie”. General information, not legal advice.
      </p>
    </div>
  );
}
