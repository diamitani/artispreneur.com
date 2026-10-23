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
  DAILY_ITEMS,
  DAILY_TOPICS,
  latestEditionDate,
} from "@/lib/daily/news";
import { absoluteUrl, pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Artist Daily News | Music Industry News for Independent Artists",
  description:
    "Artist Daily News on Artispreneur: the music industry stories that matter to independent artists, with original commentary, named sources, and one practical move per story.",
  path: "/daily",
});

export default function DailyEditionPage() {
  const edition = latestEditionDate();
  const items = [...DAILY_ITEMS].sort((a, b) => (a.date < b.date ? 1 : -1));
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <EntitySchema />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Artist Daily News, latest edition",
          itemListElement: items.map((item, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: absoluteUrl(`/daily/${item.slug}`),
            name: item.title,
          })),
        }}
      />
      <Breadcrumbs items={[{ name: "Daily News", path: "/daily" }]} />
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Artist Daily News · Latest edition {edition}
      </p>
      <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        The news, translated for independent artists.
      </h1>
      <div className="mt-6">
        <AnswerBlock>
          Artist Daily News is Artispreneur&apos;s daily music industry news
          section. Every story carries original commentary on what it means
          for independent artists, a named source with a link to the original
          report, and one practical next step: a directory hub, a skill, or a
          free course. No republished wire copy, no story without a so-what.
        </AnswerBlock>
      </div>

      <nav aria-label="News topics" className="mt-8 flex flex-wrap gap-2">
        {DAILY_TOPICS.map((t) => (
          <Link
            key={t.slug}
            href={`/daily/topic/${t.slug}`}
            className="rounded-full border border-line bg-elevated px-4 py-1.5 text-sm font-medium text-ink-soft transition hover:border-brand hover:text-brand"
          >
            {t.label}
          </Link>
        ))}
        <Link
          href="/daily/archive"
          className="rounded-full border border-line bg-elevated px-4 py-1.5 text-sm font-medium text-ink-soft transition hover:border-brand hover:text-brand"
        >
          Archive
        </Link>
      </nav>

      <ul className="mt-10 space-y-6">
        {items.map((item) => (
          <li
            key={item.slug}
            className="rounded-ap border border-line bg-elevated p-6 shadow-ap"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
              {item.topicLabel} · {item.date} · Source: {item.sourceName}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink">
              <Link href={`/daily/${item.slug}`} className="hover:text-brand">
                {item.title}
              </Link>
            </h2>
            <p className="mt-2 leading-relaxed text-ink-soft">{item.summary}</p>
            <Link
              href={`/daily/${item.slug}`}
              className="mt-3 inline-block font-semibold text-brand hover:underline"
            >
              Read the story and what it means for you
            </Link>
          </li>
        ))}
      </ul>

      <AdSlot surface="daily" house="directory" slot="edition-inline" />
      <NewsletterBlock
        heading="Get Artist Daily News by email"
        body="The Brief carries the day's stories with the commentary attached: what happened, why it matters to independent artists, and the one move worth making. Unsubscribe any time."
      />
    </div>
  );
}
