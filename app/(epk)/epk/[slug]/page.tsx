import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EPK_META, EPK_SLUGS, isEpkSlug } from "@/lib/epk/public-epks";

/**
 * Public EPK pages. Only real artists live here (/epk/pat-dia).
 * Real artist pages are at /artists/<slug>; retired sample URLs redirect (see next.config.mjs).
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
    <iframe
      src={`/epk-showcase/${params.slug}.html`}
      title={meta.title}
      className="fixed inset-0 h-screen w-screen border-0"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    />
  );
}
