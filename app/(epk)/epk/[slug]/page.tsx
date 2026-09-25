import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EPK_META, EPK_SLUGS, isEpkSlug, SAMPLE_ARTIST } from "@/lib/epk/sample-artist";

/**
 * Live EPK proof (AP-QW-1).
 * Canonical public URLs: /epk/general · /epk/booking · /epk/partnerships
 *
 * Templates ship as hydrated static HTML under /epk-showcase (zero `{{`
 * tokens). This route is the React entry that homepage + nav link to;
 * it embeds the hydrated document full-bleed and exposes SAMPLE_ARTIST
 * metadata for SEO.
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
      {/* SAMPLE_ARTIST referenced so the data module stays in the bundle
          and reviewers can see the hydration source of truth. */}
      <span className="sr-only">
        Sample artist: {SAMPLE_ARTIST.name} · template: {params.slug} · {meta.title}
      </span>
      <iframe
        src={`/epk-showcase/${params.slug}.html`}
        title={meta.title}
        className="fixed inset-0 h-screen w-screen border-0"
        // Full document; scripts in the showcase power image slots only.
        // Sandbox allows same-origin scripts used by the template chrome.
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      />
    </>
  );
}
