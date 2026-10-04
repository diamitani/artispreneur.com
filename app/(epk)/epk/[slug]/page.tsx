import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EPK_META, EPK_SLUGS, isEpkSlug, SAMPLE_ARTIST } from "@/lib/epk/sample-artist";

/**
 * Live EPK proof (AP-QW-1).
 * Public URLs: /epk/general · /epk/booking · /epk/partnerships · /epk/pat-dia
 * (Real artist pages live at /artists/<slug>; /epk/profile redirects there.)
 */

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return EPK_SLUGS.map((slug) => ({ slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  if (!isEpkSlug(params.slug)) return { title: "EPK not found" };
  const meta = EPK_META[params.slug];
  return {
    title: meta.title,
    description: meta.description,
    robots: { index: false, follow: true },
  };
}

export default function EpkPage({ params }: Props) {
  if (!isEpkSlug(params.slug)) notFound();

  const meta = EPK_META[params.slug];

  return (
    <>
      <span className="sr-only">
        Sample artist: {SAMPLE_ARTIST.name} · template: {params.slug} · {meta.title}
      </span>
      <iframe
        src={`/epk-showcase/${params.slug}.html`}
        title={meta.title}
        className="fixed inset-0 h-screen w-screen border-0"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      />
    </>
  );
}
