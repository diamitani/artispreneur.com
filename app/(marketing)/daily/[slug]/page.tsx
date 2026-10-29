import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { AdSlot } from "@/components/content/AdSlot";
import {
  AnswerBlock,
  Breadcrumbs,
  EntitySchema,
  MoneyCta,
} from "@/components/content/blocks";
import { NewsletterBlock } from "@/components/content/NewsletterBlock";
import {
  DAILY_ITEMS,
  getDailyItem,
  relatedDailyItems,
} from "@/lib/daily/news";
import { absoluteUrl, pageMetadata, SITE_URL } from "@/lib/seo/site";

export function generateStaticParams() {
  return DAILY_ITEMS.map((i) => ({ slug: i.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const item = getDailyItem(params.slug);
  if (!item) return { title: "Story not found" };
  return pageMetadata({
    title: `${item.title} | Artist Daily News`,
    description: item.summary,
    path: `/daily/${item.slug}`,
    type: "article",
    publishedTime: item.date,
    modifiedTime: item.date,
  });
}

export default function DailyArticlePage({
  params,
}: {
  params: { slug: string };
}) {
  const item = getDailyItem(params.slug);
  if (!item) notFound();
  const related = relatedDailyItems(item);
  const url = absoluteUrl(`/daily/${item.slug}`);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <EntitySchema />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: item.title,
          description: item.summary,
          datePublished: item.date,
          dateModified: item.date,
          mainEntityOfPage: url,
          author: { "@id": `${SITE_URL}/#patrick-diamitani` },
          publisher: { "@id": `${SITE_URL}/#organization` },
          isBasedOn: item.sourceUrl,
        }}
      />
      <Breadcrumbs
        items={[
          { name: "Daily News", path: "/daily" },
          { name: item.topicLabel, path: `/daily/topic/${item.topic}` },
          { name: item.title, path: `/daily/${item.slug}` },
        ]}
      />

      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Artist Daily News · {item.topicLabel} · {item.date}
      </p>
      <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        {item.title}
      </h1>

      <div className="mt-6">
        <AnswerBlock>{item.answer}</AnswerBlock>
      </div>

      <article>
        <h2 className="mt-10 font-display text-2xl font-bold text-ink">
          What was reported
        </h2>
        <p className="mt-3 leading-relaxed text-ink-soft">{item.summary}</p>
        <p className="mt-3 text-sm text-ink-faint">
          Source:{" "}
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-brand hover:underline"
          >
            {item.sourceName}
          </a>
          . Summary and commentary below are original to Artispreneur.
        </p>
        <h2 className="mt-10 font-display text-2xl font-bold text-ink">
          What it means for independent artists
        </h2>
        {item.commentary.map((para) => (
          <p key={para.slice(0, 40)} className="mt-4 leading-relaxed text-ink-soft">
            {para}
          </p>
        ))}
      </article>

      <AdSlot surface="daily" house="audit" slot="article-inline" />

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-ap border border-line bg-elevated p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
            Related directory hub
          </p>
          <p className="mt-2 text-ink-soft">{item.directory.label}.</p>
          <Link
            href={item.directory.href}
            className="mt-3 inline-block font-semibold text-brand hover:underline"
          >
            Open the hub
          </Link>
        </div>
        <div className="rounded-ap border border-line bg-elevated p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
            One skill to run
          </p>
          <p className="mt-2 text-ink-soft">{item.skill.label}.</p>
          <Link
            href={item.skill.href}
            className="mt-3 inline-block font-semibold text-brand hover:underline"
          >
            See the service
          </Link>
        </div>
      </section>

      <MoneyCta
        eyebrow="Free course"
        title={item.courseLabel}
        body="The Academy course connected to this story. Video up top, the full written lesson underneath, and a checklist to act on. Start the first lesson free."
        href={`/academy/${item.courseSlug}`}
        cta="Start the free lesson"
      />

      {related.length > 0 && (
        <section className="mt-4">
          <h2 className="font-display text-2xl font-bold text-ink">
            More from Artist Daily News
          </h2>
          <ul className="mt-4 space-y-3">
            {related.map((r) => (
              <li key={r.slug}>
                <Link
                  href={`/daily/${r.slug}`}
                  className="block rounded-ap border border-line bg-elevated p-4 font-medium text-ink transition hover:border-brand"
                >
                  {r.title}
                  <span className="mt-1 block text-sm font-normal text-ink-soft">
                    {r.topicLabel} · {r.date} · Source: {r.sourceName}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <NewsletterBlock
        heading="Get Artist Daily News by email"
        body="The Brief carries the day's stories with the commentary attached: what happened, why it matters to independent artists, and the one move worth making. Unsubscribe any time."
      />
    </div>
  );
}
