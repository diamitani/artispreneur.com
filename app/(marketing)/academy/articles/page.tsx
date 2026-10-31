import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { ButtonLink } from "@/components/ui/button";
import { absoluteUrl, pageMetadata } from "@/lib/seo/site";
import {
  getArticles,
  getAllTopicTags,
} from "@/lib/articles";
import { ArticleLibrary } from "./ArticleLibrary";

export const metadata = pageMetadata({
  title: "Academy Articles | Free Music Business Articles, Tutorials & News",
  description:
    "The Artispreneur Academy article library: every course as a free in-depth article, plus tutorials and music business news. Read the playbook for the business of music.",
  path: "/academy/articles",
});

export default function ArticlesIndex() {
  const articles = getArticles();
  const topicTags = getAllTopicTags();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Artispreneur Academy articles",
          itemListElement: articles.map((a, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: absoluteUrl(`/academy/articles/${a.slug}`),
            name: a.title,
          })),
        }}
      />

      <section className="mb-10 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
          Academy
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
          Articles, tutorials, and music business news.
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">
          The Academy&apos;s content hub. Every course, written out as a free
          in-depth article you can read start to finish — with tutorials and
          industry news joining the library soon. No account needed.
        </p>
      </section>

      <ArticleLibrary articles={articles} topicTags={topicTags} />

      {/* Cross-links to the other Academy lanes */}
      <section className="mt-16">
        <SectionHeading
          eyebrow="The Academy"
          title="More ways to learn"
          sub="The articles are one lane of the Academy. Watch the video courses, or take the whole collection home as eBooks."
          className="mb-8"
        />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              Courses
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink">
              Watch the video courses
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Each article pairs with a full video course: watch the lesson,
              follow the written guide, and finish with a deliverable.
            </p>
            <ButtonLink href="/academy#catalog" className="mt-4">
              Browse the courses
            </ButtonLink>
          </div>
          <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              eBooks
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink">
              Download the eBooks
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              All 17 courses compiled into free PDF books — the complete
              129-page collection or one book per section.
            </p>
            <ButtonLink href="/academy/ebooks" className="mt-4">
              Browse the eBooks
            </ButtonLink>
          </div>
        </div>
      </section>

      <p className="mt-10 text-sm leading-relaxed text-ink-soft">
        Educational notice: articles are educational material, not legal, tax,
        or financial advice. Verify current requirements with official sources
        and a qualified professional. Looking for something specific?{" "}
        <Link
          href="/academy"
          className="font-semibold text-brand hover:underline"
        >
          Start with the Academy courses
        </Link>
        .
      </p>
    </div>
  );
}
