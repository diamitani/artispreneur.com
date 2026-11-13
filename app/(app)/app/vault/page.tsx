import type { Metadata } from "next";
import Link from "next/link";
import {
  AddressBook,
  ArrowRight,
  Books,
  FileText,
  Kanban,
  MusicNotes,
  Newspaper,
  PencilSimple,
  PlugsConnected,
  Signature,
} from "@phosphor-icons/react/dist/ssr";
import { formatRelative, loadRecordForPage } from "@/lib/record-page";
import { INTAKE_FIELDS, INTAKE_LABELS } from "@/lib/record";
import { PRODUCT_AREAS } from "@/lib/brand";
import { getSection } from "@/lib/ia";
import { createServiceClient } from "@/lib/supabase/server";
import { identityFilled, identityWithRecordDefaults, IDENTITY_FIELDS, IDENTITY_LABELS } from "@/lib/contracts/prefill";
import { listArtistContracts, loadBusinessIdentity, STATUS_LABELS } from "@/lib/vault/contracts";
import { Badge, Card, Notice, PageHeader, ProgressRing, SectionTitle, SubNav } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: PRODUCT_AREAS.vault.name,
  description: PRODUCT_AREAS.vault.description,
};

export const dynamic = "force-dynamic";

const IDENTITY_PREVIEW = ["legalName", "entityName", "state", "proAffiliation"] as const;

export default async function VaultPage() {
  const { record, userId, email } = await loadRecordForPage();
  const section = getSection("vault");
  const sb = userId ? createServiceClient() : null;
  const [{ identity: saved, ready: identityReady }, { contracts, ready: contractsReady }] = sb && userId
    ? await Promise.all([loadBusinessIdentity(sb, userId), listArtistContracts(sb, userId)])
    : [{ identity: null, ready: false }, { contracts: [], ready: false }];
  const identity = saved
    ? identityWithRecordDefaults(saved, { artistName: record?.artistName, city: record?.profile?.city, email })
    : null;
  const profile = record?.profile ?? null;
  const n = (v: number | null | undefined) => (v === null || v === undefined ? "—" : v);

  const shelves = [
    {
      href: "/app/vault/contracts",
      icon: Signature,
      title: "Contracts",
      body: "Split sheets, producer deals, licenses and management agreements. Pre-filled from your record, private to you.",
      stat: contractsReady ? `${contracts.length} saved` : "Set up",
    },
    {
      href: "/app/catalog",
      icon: MusicNotes,
      title: "Catalog",
      body: "Masters, ISRCs, credits, splits and audio. The source for every release task and split sheet.",
      stat: `${n(record?.counts.tracks)} tracks`,
    },
    {
      href: "/app/workspace?tab=record",
      icon: FileText,
      title: "Files & profile",
      body: "Private files agents may cite: press clippings, lyrics, release briefs, bios.",
      stat: `${n(record?.counts.materials)} files`,
    },
    {
      href: "/app/library",
      icon: Books,
      title: "Outputs",
      body: "Every bio, pitch, plan and doc an agent or skill has made for you, dated and searchable.",
      stat: `${n(record?.counts.outputs)} saved`,
    },
    {
      href: "/app/epk",
      icon: Newspaper,
      title: "EPKs",
      body: "Press kits with readiness scores, ready to send to bookers, press and brands.",
      stat: `${n(record?.counts.epks)} kits`,
    },
    {
      href: "/app/projects",
      icon: Kanban,
      title: "Projects",
      body: "Release plans, tasks and roadmaps.",
      stat: "Open",
    },
    {
      href: "/app/workspace?tab=contacts",
      icon: AddressBook,
      title: "Contacts",
      body: "Bookers, press, curators and collaborators you're working with.",
      stat: `${n(record?.counts.lists)} lists`,
    },
    {
      href: "/app/connections",
      icon: PlugsConnected,
      title: "Add your tools",
      body: "Apps and MCP servers that keep your Vault current without retyping.",
      stat: "Manage",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow={PRODUCT_AREAS.vault.name}
        title={record?.artistName ? `${record.artistName}’s Vault` : "Your Artist Vault"}
        description={PRODUCT_AREAS.vault.description}
        actions={
          <ButtonLink href="/app/vault/contracts/new">
            <Signature className="h-4 w-4" /> New contract
          </ButtonLink>
        }
      />
      <SubNav label="Vault pages" active="/app/vault" items={section.links.map((l) => ({ href: l.href, label: l.label }))} />

      {!record && <Notice tone="warn">Your Vault couldn’t be loaded right now. Refresh in a minute.</Notice>}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <Card className="p-6">
          <div className="flex items-center gap-5">
            <ProgressRing value={record?.completeness ?? 0} label="Vault completeness" />
            <div>
              <p className="font-display text-lg font-bold text-ink">Vault strength</p>
              <p className="mt-1 text-sm text-ink-soft">
                The more your Vault knows, the less you type. Every agent and every contract reads it.
              </p>
            </div>
          </div>
          <ul className="mt-6 space-y-2 text-sm">
            {[
              { label: "Profile facts", done: (record?.filledFields ?? 0) === (record?.totalFields ?? 1), detail: `${record?.filledFields ?? 0}/${record?.totalFields ?? INTAKE_FIELDS.length}` },
              { label: "Business identity", done: identity ? identityFilled(identity) >= 6 : false, detail: identity ? `${identityFilled(identity)}/${IDENTITY_FIELDS.length}` : "—" },
              { label: "Catalog tracks", done: (record?.counts.tracks ?? 0) > 0, detail: String(n(record?.counts.tracks)) },
              { label: "Contracts", done: contracts.length > 0, detail: contractsReady ? String(contracts.length) : "—" },
              { label: "EPK", done: (record?.counts.epks ?? 0) > 0, detail: String(n(record?.counts.epks)) },
              { label: "Saved outputs", done: (record?.counts.outputs ?? 0) > 0, detail: String(n(record?.counts.outputs)) },
            ].map((row) => (
              <li key={row.label} className="flex items-center justify-between rounded-lg bg-muted px-3 py-2">
                <span className="flex items-center gap-2 text-ink">
                  <span className={row.done ? "h-2 w-2 rounded-full bg-success" : "h-2 w-2 rounded-full bg-line"} aria-hidden="true" />
                  {row.label}
                </span>
                <span className="text-ink-soft">{row.detail}</span>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-6">
          <Card className="p-6">
            <SectionTitle
              title="Business identity"
              action={<Link href="/app/vault/identity" className="text-sm font-semibold text-brand hover:underline">Edit</Link>}
            />
            <p className="-mt-2 mb-4 text-sm text-ink-soft">Saved once, used in every contract: your legal name, company, address and PRO details.</p>
            {!identityReady && <Notice tone="warn">Business identity storage isn’t set up yet (migration 024).</Notice>}
            {identity && (
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {IDENTITY_PREVIEW.map((f) => (
                  <div key={f} className="min-w-0">
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{IDENTITY_LABELS[f]}</dt>
                    <dd className="mt-1 break-words text-sm text-ink">{identity[f] || <span className="text-ink-faint">Not added</span>}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Card>

          <Card className="p-6">
            <SectionTitle title="Identity & goals" action={<Link href="/intake" className="text-sm font-semibold text-brand hover:underline">Edit</Link>} />
            {profile ? (
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {INTAKE_FIELDS.slice(0, 6).map((f) => (
                  <div key={f} className="min-w-0">
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{INTAKE_LABELS[f]}</dt>
                    <dd className="mt-1 break-words text-sm text-ink">{profile[f]?.trim() || <span className="text-ink-faint">Not answered</span>}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="rounded-xl border border-dashed border-line p-6 text-center">
                <p className="font-semibold text-ink">No answers yet</p>
                <p className="mt-1 text-sm text-ink-soft">Eleven quick questions. About three minutes. Agents use them in every session.</p>
                <ButtonLink href="/intake" className="mt-4" size="sm">
                  <PencilSimple className="h-4 w-4" /> Start setup
                </ButtonLink>
              </div>
            )}
          </Card>
        </div>
      </div>

      {contracts.length > 0 && (
        <section>
          <SectionTitle title="Recent contracts" action={<Link href="/app/vault/contracts" className="text-sm font-semibold text-brand hover:underline">All contracts</Link>} />
          <ul className="divide-y divide-line overflow-hidden rounded-ap border border-line bg-card">
            {contracts.slice(0, 3).map((c) => (
              <li key={c.id}>
                <Link href={`/app/vault/contracts/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted">
                  <Signature className="h-5 w-5 shrink-0 text-brand" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{c.title}</span>
                  <Badge>{STATUS_LABELS[c.status]}</Badge>
                  <span className="hidden text-xs text-ink-faint sm:inline">{formatRelative(c.updatedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <SectionTitle title="Everything in your Vault" />
        <div className="grid gap-3 sm:grid-cols-2">
          {shelves.map((m) => (
            <Link key={m.title} href={m.href} className="ap-card ap-card-interactive flex gap-4 p-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted text-brand">
                <m.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{m.title}</span>
                  <Badge>{m.stat}</Badge>
                </span>
                <span className="mt-1 block text-sm text-ink-soft">{m.body}</span>
              </span>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-ink-faint" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
