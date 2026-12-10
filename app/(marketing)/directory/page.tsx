import Link from "next/link";
import { DirectoryView } from "@/components/directory/DirectoryView";
import { JsonLd } from "@/components/seo/JsonLd";
import { EntitySchema } from "@/components/content/blocks";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import {
  CATEGORY_HUBS,
  CITY_HUBS,
  GENRE_HUBS,
  hubPath,
} from "@/lib/seo/directory-hubs";
import { absoluteUrl } from "@/lib/seo/site";
import { PitchListEntry } from "./PitchListEntry";

export const metadata = {
  title: `Industry Directory: ${DIRECTORY_TOTAL_LABEL}+ venues & contacts`,
  description: `One of the largest music-industry directories an independent artist can search: ${DIRECTORY_TOTAL_LABEL}+ venues, studios, curators, press, radio, and blogs. Browse free; sign up free for contacts and CSV at no extra cost.`,
  alternates: { canonical: absoluteUrl("/directory") },
};

type PageProps = {
  searchParams?: { category?: string };
};

/** Public industry directory. The signed-in copy lives at /app/shop/directory. */
export default function DirectoryPage({ searchParams }: PageProps) {
  return (
    <>
      <EntitySchema />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Artispreneur Industry Directory",
          url: absoluteUrl("/directory"),
          description: `Searchable directory of ${DIRECTORY_TOTAL_LABEL} music industry contacts: venues, playlist curators, press, radio, blogs, podcasts, reviewers, and magazines.`,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: CATEGORY_HUBS.map((h, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: absoluteUrl(hubPath(h)),
              name: h.name,
            })),
          },
        }}
      />
      {/* WS13 C6: pitch list entry block above the browse grid (grid is
          inside DirectoryView, anchored for the entry form's jump). */}
      <PitchListEntry />
      <div id="directory-browse" className="scroll-mt-24">
        <DirectoryView category={searchParams?.category} />
      </div>
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <h2 className="font-display text-3xl font-bold text-ink">
          Directory guides: how each contact type works
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">
          Every hub below explains what that contact type does, how to pitch
          it, and the mistakes that end the conversation, then links into the
          live directory. Start with the category your next release needs.
        </p>
        <h3 className="mt-8 text-sm font-semibold uppercase tracking-[0.18em] text-ink-faint">
          By category
        </h3>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_HUBS.map((h) => (
            <li key={h.slug}>
              <Link
                href={hubPath(h)}
                className="block rounded-ap border border-line bg-elevated p-4 font-medium text-ink transition hover:border-brand"
              >
                {h.name}
                {h.countLabel && (
                  <span className="mt-1 block text-sm font-normal text-ink-soft">
                    {h.countLabel} contacts, plus the pitch guide
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
        <h3 className="mt-8 text-sm font-semibold uppercase tracking-[0.18em] text-ink-faint">
          By genre
        </h3>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GENRE_HUBS.map((h) => (
            <li key={h.slug}>
              <Link
                href={hubPath(h)}
                className="block rounded-ap border border-line bg-elevated p-4 font-medium text-ink transition hover:border-brand"
              >
                {h.name}
              </Link>
            </li>
          ))}
        </ul>
        <h3 className="mt-8 text-sm font-semibold uppercase tracking-[0.18em] text-ink-faint">
          By city
        </h3>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CITY_HUBS.map((h) => (
            <li key={h.slug}>
              <Link
                href={hubPath(h)}
                className="block rounded-ap border border-line bg-elevated p-4 font-medium text-ink transition hover:border-brand"
              >
                {h.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
