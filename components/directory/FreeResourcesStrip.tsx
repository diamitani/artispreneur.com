import Link from "next/link";
import { ArrowRight, Gift } from "@phosphor-icons/react/dist/ssr";
import { ARTIST_RESOURCES, FEATURED_FREE_IDS, FREE_RESOURCES } from "@/lib/artist-resources";
import { ResourceCard } from "./ResourceCard";

/** Highlighted "free right now" band shown on the contacts tab. */
export function FreeResourcesStrip({ basePath }: { basePath: string }) {
  const picks = FEATURED_FREE_IDS.map((id) => ARTIST_RESOURCES.find((r) => r.id === id)).filter(
    (r): r is NonNullable<typeof r> => Boolean(r),
  );
  return (
    <section
      aria-labelledby="free-resources-heading"
      className="rounded-2xl border border-gold/60 bg-gradient-to-br from-gold-soft to-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-ink">
            <Gift className="h-4 w-4" weight="fill" aria-hidden /> Free for artists
          </p>
          <h2 id="free-resources-heading" className="mt-1 font-display text-xl font-bold text-ink sm:text-2xl">
            {FREE_RESOURCES.length} free tools &amp; services, checked and linked
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-soft">
            Royalty collection, recording, networking and more. Each one is free to use or free to start, confirmed on the
            company&apos;s own site.
          </p>
        </div>
        <Link
          href={`${basePath}/resources`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand"
        >
          See all free resources <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {picks.map((r) => (
          <li key={r.id}>
            <ResourceCard resource={r} compact />
          </li>
        ))}
      </ul>
    </section>
  );
}
