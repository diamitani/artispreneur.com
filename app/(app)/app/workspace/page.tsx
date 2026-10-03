import type { Metadata } from "next";
import Link from "next/link";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { listLibrary } from "@/lib/library/server";
import type { LibraryItem, LibraryKind } from "@/lib/library/map";
import ArtistProfileClient from "@/components/profile/ArtistProfileClient";
import AsanaProjectWorkspace from "@/components/projects/AsanaProjectWorkspace";
import { EmptyState, PageHeader, TabLinks } from "@/components/console/kit";

export const metadata: Metadata = {
  title: "Workspace",
  description: "Your artist record, saved outputs, projects, contacts and catalog in one place.",
};
export const dynamic = "force-dynamic";

const TABS = [
  { id: "library", label: "Library" },
  { id: "record", label: "Artist record" },
  { id: "projects", label: "Projects" },
  { id: "contacts", label: "Contacts" },
  { id: "catalog", label: "Catalog" },
] as const;

const KINDS: { id: "all" | LibraryKind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "epk", label: "EPKs" },
  { id: "bio", label: "Bios" },
  { id: "plan", label: "Plans" },
  { id: "pitch", label: "Pitches" },
  { id: "video", label: "Video" },
  { id: "document", label: "Docs" },
];

export default async function WorkspacePage({ searchParams }: { searchParams: { tab?: string; kind?: string } }) {
  const tab = TABS.find((t) => t.id === searchParams.tab)?.id ?? "library";
  const kind = KINDS.find((k) => k.id === searchParams.kind)?.id ?? "all";

  return (
    <div>
      <div className="mx-auto max-w-6xl space-y-5 px-4 pt-8 sm:px-6">
        <PageHeader
          eyebrow="Workspace"
          title="Your business, in one place"
          subtitle="Everything you've made, everything the agents know about you, and the work in progress."
        />
        <TabLinks active={tab} tabs={TABS.map((t) => ({ ...t, href: `/app/workspace?tab=${t.id}` }))} />
      </div>

      {tab === "library" && <LibraryTab kind={kind} />}
      {tab === "record" && <ArtistProfileClient />}
      {tab === "projects" && <AsanaProjectWorkspace />}
      {tab === "contacts" && (
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <EmptyState
            title="Find the people who book, play and publish your music"
            body="Search the industry directory by channel, genre and city, then pitch with one of the outreach skills."
            href="/directory"
            cta="Open the directory"
          />
        </div>
      )}
      {tab === "catalog" && (
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <EmptyState
            title="Your catalog of tracks, splits and rights"
            body="Upload tracks, document who wrote what, and keep metadata clean for every release."
            href="/app/catalog"
            cta="Open your catalog"
          />
        </div>
      )}
    </div>
  );
}

async function LibraryTab({ kind }: { kind: string }) {
  let items: LibraryItem[] = [];
  if (isSupabaseConfigured()) {
    try {
      const {
        data: { user },
      } = await createServerAuthClient().auth.getUser();
      if (user) items = await listLibrary(createServiceClient(), user.id);
    } catch {
      /* empty state below */
    }
  }
  const shown = kind === "all" ? items : items.filter((i) => i.kind === kind);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by type">
        {KINDS.map((k) => (
          <Link
            key={k.id}
            href={`/app/workspace?tab=library${k.id === "all" ? "" : `&kind=${k.id}`}`}
            aria-current={k.id === kind ? "page" : undefined}
            className={
              k.id === kind
                ? "rounded-full border border-ink bg-ink px-3 py-1.5 text-sm font-medium text-white"
                : "rounded-full border border-line bg-card px-3 py-1.5 text-sm font-medium text-ink-soft transition hover:border-ink/30 hover:text-ink"
            }
          >
            {k.label}
          </Link>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={items.length === 0 ? "Nothing saved yet" : "Nothing of this type yet"}
          body="Run a skill from the marketplace and the finished work is saved here automatically."
          href="/app/marketplace"
          cta="Browse skills"
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((i) => (
            <li key={i.id}>
              <Link href={i.href} className="flex h-full flex-col rounded-ap border border-line bg-card p-5 shadow-ap transition hover:border-brand/60">
                <span className="flex items-center justify-between gap-2">
                  <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-soft">{i.typeLabel}</span>
                  {i.readiness != null && <span className="text-xs font-semibold text-brand">Readiness {i.readiness}/100</span>}
                  {i.status && i.readiness == null && <span className="text-xs text-ink-faint">{i.status}</span>}
                </span>
                <span className="mt-3 font-display text-lg font-bold leading-snug text-ink">{i.title}</span>
                <span className="mt-auto pt-3 text-xs text-ink-faint">
                  {i.deskName ? `${i.deskName} · ` : ""}
                  Updated <time dateTime={i.updatedAt}>{new Date(i.updatedAt).toLocaleDateString()}</time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
