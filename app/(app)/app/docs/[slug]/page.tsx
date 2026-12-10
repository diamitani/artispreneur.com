import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocBody } from "@/components/docs/DocBody";
import { DOC_PAGES, getDocPage } from "@/lib/docs/content";

export function generateStaticParams() {
  return DOC_PAGES.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const page = getDocPage(params.slug);
  return { title: page ? `${page.title} | Docs` : "Docs" };
}

export default function DocPageRoute({ params }: { params: { slug: string } }) {
  const page = getDocPage(params.slug);
  if (!page) notFound();
  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <header>
        <p className="text-sm text-ink-faint">
          <Link href="/app/docs" className="hover:underline">Docs</Link>
        </p>
        <h1 className="ap-page-title mt-1 font-display text-3xl font-bold text-ink">{page.title}</h1>
        <p className="mt-1 text-sm text-ink-soft">{page.summary}</p>
      </header>
      <DocBody blocks={page.blocks} />
    </article>
  );
}
