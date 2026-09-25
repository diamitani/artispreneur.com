import Link from "next/link";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { DirectoryCategoryGrid } from "@/components/marketing/DirectoryCategoryGrid";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

export function DirectoryShowcase() {
  return (
    <section className="border-b border-line bg-muted/40">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <SectionHeading
          eyebrow="Industry directory"
          title="A world-class music-industry Rolodex — among the largest an independent artist can search."
          sub={`${DIRECTORY_TOTAL_LABEL} venues, radio stations, playlist curators, press, blogs, and more — searchable like a data platform. Browse by category below; the full graph lives on /directory.`}
          align="center"
          className="mb-10"
        />

        <div className="mb-8 flex flex-wrap items-center justify-center gap-3 text-sm">
          {[
            `${DIRECTORY_TOTAL_LABEL} listings`,
            "Radio · playlists · venues · press",
            "Contacts unlock in Workspace",
          ].map((s) => (
            <span
              key={s}
              className="rounded-full border border-line bg-card px-3 py-1.5 font-medium text-ink-soft shadow-sm"
            >
              {s}
            </span>
          ))}
        </div>

        <DirectoryCategoryGrid showTotalBanner={false} className="mb-2" />

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/directory"
            className="rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            Search {DIRECTORY_TOTAL_LABEL} listings →
          </Link>
          <Link
            href="/signup?next=/directory"
            className="rounded-ap border border-line bg-card px-6 py-3 font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
          >
            Sign up to unlock contacts
          </Link>
        </div>
      </div>
    </section>
  );
}
