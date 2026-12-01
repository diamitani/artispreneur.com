import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EPK_META, EPK_SLUGS, isEpkSlug } from "@/lib/epk/public-epks";
import { pageMetadata } from "@/lib/seo/site";
import EpkFrame from "@/components/epk/EpkFrame";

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
  return pageMetadata({
    title: meta.title,
    description: meta.description,
    path: `/epk/${params.slug}`,
    noindex: true,
  });
}

export default function EpkPage({ params }: Props) {
  if (!isEpkSlug(params.slug)) notFound();

  const meta = EPK_META[params.slug];

  return <EpkFrame src={`/epk-showcase/${params.slug}.html`} title={meta.title} />;
}
