import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ButtonLink } from "@/components/ui/button";
import { absoluteUrl, pageMetadata } from "@/lib/seo/site";
import {
  articlesByTag,
  formatArticleDate,
  getAllTagSlugs,
  isContentTypeTag,
  tagLabel,
  type Article,
} from "@/lib/articles";

export function generateStaticParams() {
  return getAllTagSlugs().map((tag) => ({ tag }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag } = await params;
  const label = tagLabel(tag);
  if (!label) return {};
  const isType = isContentTypeTag(tag);
  return pageMetadata({
    title: isType
      ? `${label} | Artispreneur Academy`
      : `Articles about ${label} | Artispreneur Academy`,
    description: isType
      ? `Browse ${label.toLowerCase()} from the Artispreneur Academy — free music business content for independent artists.`
      : `Free music business articles about ${label.toLowerCase()} from the Artispreneur Academy.`,
    path: `/academy/articles/tag/${tag}`,
  });
}

function ArticleCard({ article }: { article: Article }) {
  return (
    <article className="flex flex-col rounded-ap border border-line bg-card p-6 shadow-ap transition-shadow hover:shadow-ap-lg">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
        {article.typeLabel.slice(0, -1)}
      </p>
      <h2 className="mt-2 font-display text-xl font-bold leading-snug text-ink">
        <Link
          href={`/academy/articles/${article.slug}`}
          className="hover:text-brand"
        >
          {article.title}
        </Link>
      </h2>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">
        {article.description}
      </p>
      <p className="mt-4 text-xs font-medium text-ink-faint">
        {formatArticleDate(article.date)} &middot; {article.readingMinutes}{" "}
        min read
      </p>
      <Link
        href={`/academy/articles/${article.slug}`}
        className="mt-3 text-sm font-semibold text-brand hover:text-brand-deep hover:underline"
      >
        Read the article &rarr;
      </Link>
    </article>
  );
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag } = await params;
  const label = tagLabel(tag);
  if (!label) notFound();
  const articles = articlesByTag(tag);
  const isType = isContentTypeTag(tag);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: isType
            ? `Artispreneur Academy ${label.toLowerCase()}`
            : `Artispreneur Academy articles about ${label}`,
          itemListElement: articles.map((a, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: absoluteUrl(`/academy/articles/${a.slug}`),
            name: a.title,
          })),
        }}
      />

      <nav aria-label="Breadcrumb" className="text-sm text-ink-faint">
        <Link href="/academy" className="hover:text-brand hover:underline">
          Academy
        </Link>
        <span className="mx-2" aria-hidden>
          /
        </span>
        <Link
          href="/academy/articles"
          className="hover:text-brand hover:underline"
        >
          Articles
        </Link>
      </nav>

      <section className="mb-10 mt-6 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
          {isType ? "Content type" : "Topic"}
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
          {label}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">
          {articles.length}{" "}
          {articles.length === 1 ? "piece" : "pieces"} in the Academy library.
        </p>
      </section>

      {articles.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <ArticleCard key={a.slug} article={a} />
          ))}
        </div>
      ) : (
        <div className="rounded-ap border border-dashed border-line bg-elevated p-10 text-center">
          <p className="font-display text-xl font-bold text-ink">
            More {label.toLowerCase()} on the way
          </p>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
            We&apos;re publishing {label.toLowerCase()} into the library soon.
            Start with what&apos;s live now.
          </p>
          <ButtonLink href="/academy/articles" className="mt-5">
            Browse all articles
          </ButtonLink>
        </div>
      )}

      <div className="mt-10">
        <Link
          href="/academy/articles"
          className="text-sm font-semibold text-brand hover:underline"
        >
          &larr; Back to the article library
        </Link>
      </div>
    </div>
  );
}
