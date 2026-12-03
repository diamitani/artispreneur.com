import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { loadRecordForPage } from "@/lib/record-page";
import { createServiceClient } from "@/lib/supabase/server";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  CONTRACT_COUNT,
  CONTRACT_SUMMARIES,
  RIGHTS_LABELS,
  getLibraryContract,
  listContracts,
} from "@/lib/contracts/library";
import { defaultSide, defaultTerms, emptyIdentity, identityFilled, identityWithRecordDefaults, TRACK_LINKED_CONTRACTS } from "@/lib/contracts/prefill";
import { listTrackOptions, loadBusinessIdentity } from "@/lib/vault/contracts";
import { listFolders } from "@/lib/folders/store";
import { UUID_RE } from "@/lib/folders/shared";
import { Notice, PageHeader } from "@/components/ui/primitives";
import TemplatePicker from "@/components/vault/TemplatePicker";
import ContractBuilder from "@/components/vault/ContractBuilder";
import PromptContract from "@/components/contracts/PromptContract";

export const metadata: Metadata = {
  title: "New contract",
  description: "Pick a music contract template and Artispreneur fills it in from your artist record and catalog.",
};

export const dynamic = "force-dynamic";

export default async function NewContractPage({
  searchParams,
}: {
  searchParams: { template?: string; folder?: string; counterparty?: string };
}) {
  const template = searchParams.template ? getLibraryContract(searchParams.template) : null;
  // Optional: file the new contract in one of the artist's sections, and carry
  // a counterparty over from a contact record. Both are re-checked on the server.
  const { userId: viewerId } = await loadRecordForPage();
  const requestedFolder = searchParams.folder && UUID_RE.test(searchParams.folder) ? searchParams.folder.toLowerCase() : null;
  const folder =
    viewerId && requestedFolder
      ? (await listFolders(createServiceClient(), viewerId, "contracts")).folders.find((f) => f.id === requestedFolder) ?? null
      : null;
  const counterparty = (searchParams.counterparty ?? "").trim().slice(0, 200);
  const carry = [folder ? `folder=${folder.id}` : "", counterparty ? `counterparty=${encodeURIComponent(counterparty)}` : ""].filter(Boolean).join("&");

  if (!template) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <BackLink />
        <PageHeader
          eyebrow="Contracts · New contract"
          title="What are you agreeing to?"
          description={`Pick one of ${CONTRACT_COUNT} templates. We fill in your details from your record, then you review, edit and download.`}
        />
        {folder && <Notice>This contract will be filed in your “{folder.name}” section.</Notice>}
        {viewerId && <PromptContract folder={folder ? { id: folder.id, name: folder.name } : null} />}
        <p className="text-center text-sm font-semibold text-ink-soft">Or start from a template</p>
        {searchParams.template && <Notice tone="warn">That template doesn’t exist. Pick one below.</Notice>}
        <TemplatePicker
          cards={listContracts()}
          categories={CATEGORY_ORDER.map((id) => ({ id, label: CATEGORY_LABELS[id] }))}
          hrefFor={`/app/contracts/new?template={id}${carry ? `&${carry}` : ""}`}
        />
      </div>
    );
  }

  const { record, userId, email } = await loadRecordForPage();
  const sb = userId ? createServiceClient() : null;
  const [loaded, tracks] = sb && userId ? await Promise.all([loadBusinessIdentity(sb, userId), listTrackOptions(sb, userId)]) : [null, []];
  const identity = identityWithRecordDefaults(loaded?.identity ?? emptyIdentity(), {
    artistName: record?.artistName,
    city: record?.profile?.city,
    email,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <BackLink href={`/app/contracts/new${carry ? `?${carry}` : ""}`} label="All templates" />
      <PageHeader eyebrow="Contracts · New contract" title={template.title} description={CONTRACT_SUMMARIES[template.id] ?? template.whenToUse} />
      {!userId && <Notice tone="warn">Sign in to create a contract.</Notice>}
      {loaded && !loaded.ready && <Notice tone="warn">Contract storage isn’t set up yet. Apply migration 024 in Supabase before creating contracts.</Notice>}
      <ContractBuilder
        folder={folder ? { id: folder.id, name: folder.name } : null}
        defaultCounterparty={counterparty}
        template={{
          id: template.id,
          title: template.title,
          summary: CONTRACT_SUMMARIES[template.id] ?? template.whenToUse,
          parties: template.parties,
          rightsAffected: template.rightsAffected,
          moneyFields: template.moneyFields,
          riskFlags: template.riskFlags,
          intakeQuestions: template.intakeQuestions,
          trackLinked: TRACK_LINKED_CONTRACTS.has(template.id),
        }}
        identity={identity}
        identityFromVault={identityFilled(identity)}
        defaultSide={defaultSide(template.parties)}
        terms={defaultTerms(identity)}
        tracks={tracks.map((t) => ({ id: t.id, title: t.title, isrc: t.isrc, splitCount: t.splits.length }))}
        rightsLabels={RIGHTS_LABELS}
      />
    </div>
  );
}

function BackLink({ href = "/app/contracts", label = "Contracts" }: { href?: string; label?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
      <ArrowLeft className="h-4 w-4" /> {label}
    </Link>
  );
}
