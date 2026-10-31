import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ButtonLink } from "@/components/ui/button";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  pageMetadata,
} from "@/lib/seo/site";
import {
  ARTICLE_AUTHOR,
  formatArticleDate,
  getArticle,
  getArticleSlugs,
  getRelatedArticles,
  tagSlug,
  type Article,
} from "@/lib/articles";
import { ArticleBody } from "../ArticleBody";

export function generateStaticParams() {
  return getArticleSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return {};
  return pageMetadata({
    title: `${article.title} | Artispreneur Academy Articles`,
    description: article.description,
    path: `/academy/articles/${slug}`,
    type: "article",
    publishedTime: `${article.date}T09:00:00-05:00`,
  });
}

function TagChip({ tag }: { tag: string }) {
  return (
    <Link
      href={`/academy/articles/tag/${tagSlug(tag)}`}
      className="rounded-full border border-line bg-elevated px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-brand hover:text-brand"
    >
      {tag}
    </Link>
  );
}

function RelatedCard({ article }: { article: Article }) {
  return (
    <article className="flex flex-col rounded-ap border border-line bg-card p-6 shadow-ap">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
        {article.typeLabel.slice(0, -1)}
      </p>
      <h3 className="mt-2 font-display text-lg font-bold leading-snug text-ink">
        <Link
          href={`/academy/articles/${article.slug}`}
          className="hover:text-brand"
        >
          {article.title}
        </Link>
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">
        {article.description}
      </p>
      <Link
        href={`/academy/articles/${article.slug}`}
        className="mt-3 text-sm font-semibold text-brand hover:text-brand-deep hover:underline"
      >
        Read &rarr;
      </Link>
    </article>
  );
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();
  const related = getRelatedArticles(article, 3);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: article.title,
          description: article.description,
          author: { "@type": "Person", name: ARTICLE_AUTHOR },
          publisher: {
            "@type": "Organization",
            name: "Artispreneur",
            url: absoluteUrl("/"),
          },
          datePublished: article.date,
          mainEntityOfPage: absoluteUrl(`/academy/articles/${slug}`),
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Academy", path: "/academy" },
          { name: "Articles", path: "/academy/articles" },
          { name: article.title, path: `/academy/articles/${slug}` },
        ])}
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

      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
        {article.typeLabel.slice(0, -1)}
      </p>
      <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        {article.title}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-soft">
        {article.description}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-line py-4 text-sm text-ink-soft">
        <span className="font-semibold text-ink">By {ARTICLE_AUTHOR}</span>
        <span>{formatArticleDate(article.date)}</span>
        <span>{article.readingMinutes} min read</span>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <TagChip tag={article.typeLabel} />
        {article.tags.map((t) => (
          <TagChip key={t} tag={t} />
        ))}
      </div>

      <div className="mt-8">
        <ArticleBody markdown={article.body} />
      </div>

      {/* Author box */}
      <div className="mt-12 rounded-ap border border-line bg-elevated p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
          Written by
        </p>
        <p className="mt-2 font-display text-xl font-bold text-ink">
          {ARTICLE_AUTHOR}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Patrick is the founder of Artispreneur, where independent artists
          learn the business of music — and run it like one.
        </p>
      </div>

      {/* Cross-links: the other Academy lanes */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {article.courseSlug && (
          <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              Video course
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Watch the full video lesson with quizzes and a certificate.
            </p>
            <ButtonLink
              href={`/academy/${article.courseSlug}`}
              className="mt-4"
            >
              Watch the course
            </ButtonLink>
          </div>
        )}
        <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
            eBooks
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Take the whole Academy home as free downloadable PDF books.
          </p>
          <ButtonLink href="/academy/ebooks" className="mt-4">
            Get the free eBooks
          </ButtonLink>
        </div>
      </div>

      {/* Related articles */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-ink">
            Keep reading
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {related.map((a) => (
              <RelatedCard key={a.slug} article={a} />
            ))}
          </div>
        </section>
      )}

      <p className="mt-10 text-sm leading-relaxed text-ink-soft">
        Educational notice: this article is educational material, not legal,
        tax, or financial advice. Verify current requirements with official
        sources and a qualified professional.
      </p>
    </div>
  );
}
