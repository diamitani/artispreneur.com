import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { AdSlot } from "@/components/content/AdSlot";
import {
  AnswerBlock,
  Breadcrumbs,
  EntitySchema,
} from "@/components/content/blocks";
import { NewsletterBlock } from "@/components/content/NewsletterBlock";
import {
  BLOG_POSTS,
  categorySlug,
  getBlogCategories,
} from "@/lib/blog/posts";
import { absoluteUrl, pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Blog | Music Business Guides for Independent Artists",
  description:
    "Original guides and research from Artispreneur: pitching, publishing, split sheets, royalties, and the State of Independence data project. Written for working independent artists.",
  path: "/blog",
});

export default function BlogIndex() {
  const categories = getBlogCategories();
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <EntitySchema />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Artispreneur Blog",
          itemListElement: BLOG_POSTS.map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: absoluteUrl(`/blog/${p.slug}`),
            name: p.title,
          })),
        }}
      />
      <Breadcrumbs items={[{ name: "Blog", path: "/blog" }]} />
      <h1 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        The Artispreneur Blog
      </h1>
      <div className="mt-6">
        <AnswerBlock>
          The Artispreneur Blog publishes original music business guides for
          independent artists: how to pitch blogs and playlists, how split
          sheets and PRO registration protect your royalties, and the State of
          Independence research on what independent careers actually earn.
          Every guide is written by the Artispreneur team and links to one
          tool, course, or service that does the work with you.
        </AnswerBlock>
      </div>

      <nav aria-label="Blog categories" className="mt-8 flex flex-wrap gap-2">
        {categories.map((c) => (
          <Link
            key={c}
            href={`/blog/category/${categorySlug(c)}`}
            className="rounded-full border border-line bg-elevated px-4 py-1.5 text-sm font-medium text-ink-soft transition hover:border-brand hover:text-brand"
          >
            {c}
          </Link>
        ))}
        <Link
          href="/blog/feed.xml"
          className="rounded-full border border-line bg-elevated px-4 py-1.5 text-sm font-medium text-ink-soft transition hover:border-brand hover:text-brand"
        >
          RSS feed
        </Link>
      </nav>

      <ul className="mt-10 space-y-6">
        {BLOG_POSTS.map((p) => (
          <li
            key={p.slug}
            className="rounded-ap border border-line bg-elevated p-6 shadow-ap"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
              {p.category} · {p.date}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink">
              <Link href={`/blog/${p.slug}`} className="hover:text-brand">
                {p.title}
              </Link>
            </h2>
            <p className="mt-2 leading-relaxed text-ink-soft">{p.description}</p>
            <Link
              href={`/blog/${p.slug}`}
              className="mt-3 inline-block font-semibold text-brand hover:underline"
            >
              Read the guide
            </Link>
          </li>
        ))}
      </ul>

      <AdSlot surface="blog" house="academy" slot="index-inline" />
      <NewsletterBlock />
    </div>
  );
}
