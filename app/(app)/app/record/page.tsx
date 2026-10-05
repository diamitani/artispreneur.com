import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileText, MusicNotes, PencilSimple, PlugsConnected, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { loadRecordForPage } from "@/lib/record-page";
import { INTAKE_FIELDS, INTAKE_LABELS } from "@/lib/record";
import { Badge, Card, Notice, PageHeader, ProgressRing, SectionTitle, SubNav } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";
import { getSection } from "@/lib/ia";

export const metadata: Metadata = {
  title: "Artist record",
  description: "Your artist record: the facts, music and materials every Artispreneur agent reads.",
};

export const dynamic = "force-dynamic";

export default async function RecordPage() {
  const { record } = await loadRecordForPage();
  const section = getSection("record");
  const profile = record?.profile ?? null;
  const n = (v: number | null | undefined) => (v === null || v === undefined ? "—" : v);

  const modules = [
    {
      href: "/app/profile",
      icon: FileText,
      title: "Profile & materials",
      body: "Private files agents may cite: press clippings, lyrics, release briefs, bios.",
      stat: `${n(record?.counts.materials)} files`,
    },
    {
      href: "/app/catalog",
      icon: MusicNotes,
      title: "Catalog",
      body: "Masters, ISRCs, credits, splits and audio — the source for every release task.",
      stat: `${n(record?.counts.tracks)} tracks`,
    },
    {
      href: "/app/desks/business",
      icon: FileText,
      title: "Contracts & splits",
      body: "10 standard music agreements, producer contracts, sync licenses, and split sheets.",
      stat: "10 templates",
    },
    {
      href: "/directory",
      icon: UsersThree,
      title: "Contacts & lists",
      body: "Saved outreach lists from the industry directory: curators, venues, press.",
      stat: `${n(record?.counts.lists)} lists`,
    },
    {
      href: "/app/connections",
      icon: PlugsConnected,
      title: "Connections",
      body: "Linked accounts that keep your record current without retyping.",
      stat: "Manage",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="System of record"
        title={record?.artistName ?? "Your artist record"}
        description="One record, read by every agent. Update a fact here and every new deliverable uses it."
        actions={
          <ButtonLink href="/intake" variant={profile ? "secondary" : "primary"}>
            <PencilSimple className="h-4 w-4" /> {profile ? "Update answers" : "Set up my record"}
          </ButtonLink>
        }
      />
      <SubNav label="Record pages" active="/app/record" items={section.links.map((l) => ({ href: l.href, label: l.label }))} />

      {!record && <Notice tone="warn">Your record couldn’t be loaded right now. Refresh in a minute.</Notice>}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <Card className="p-6">
          <div className="flex items-center gap-5">
            <ProgressRing value={record?.completeness ?? 0} label="Record completeness" />
            <div>
              <p className="font-display text-lg font-bold text-ink">Record strength</p>
              <p className="mt-1 text-sm text-ink-soft">
                Profile facts, materials, catalog, an EPK and saved work each make your agents sharper.
              </p>
            </div>
          </div>
          <ul className="mt-6 space-y-2 text-sm">
            {[
              { label: "Profile facts", done: (record?.filledFields ?? 0) === (record?.totalFields ?? 1), detail: `${record?.filledFields ?? 0}/${record?.totalFields ?? INTAKE_FIELDS.length}` },
              { label: "Private materials", done: (record?.counts.materials ?? 0) > 0, detail: String(n(record?.counts.materials)) },
              { label: "Catalog tracks", done: (record?.counts.tracks ?? 0) > 0, detail: String(n(record?.counts.tracks)) },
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

        <Card className="p-6">
          <SectionTitle title="Identity & goals" action={<Link href="/intake" className="text-sm font-semibold text-brand hover:underline">Edit</Link>} />
          {profile ? (
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {INTAKE_FIELDS.map((f) => (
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
              <ButtonLink href="/intake" className="mt-4" size="sm">Start setup</ButtonLink>
            </div>
          )}
        </Card>
      </div>

      <section>
        <SectionTitle title="Everything on your record" />
        <div className="grid gap-3 sm:grid-cols-2">
          {modules.map((m) => (
            <Link key={m.href} href={m.href} className="ap-card ap-card-interactive flex gap-4 p-5">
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
