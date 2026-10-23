import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AnswerBlock,
  Breadcrumbs,
  EntitySchema,
} from "@/components/content/blocks";
import { NewsletterBlock } from "@/components/content/NewsletterBlock";
import { DAILY_TOPICS, getDailyByTopic } from "@/lib/daily/news";
import { pageMetadata } from "@/lib/seo/site";

export function generateStaticParams() {
  return DAILY_TOPICS.map((t) => ({ topic: t.slug }));
}

function resolveTopic(slug: string) {
  return DAILY_TOPICS.find((t) => t.slug === slug);
}

export function generateMetadata({ params }: { params: { topic: string } }) {
  const topic = resolveTopic(params.topic);
  if (!topic) return { title: "Topic not found" };
  const hasItems = getDailyByTopic(topic.slug).length > 0;
  return pageMetadata({
    title: `${topic.label} | Artist Daily News`,
    description: topic.blurb,
    path: `/daily/topic/${topic.slug}`,
    // A topic lane with no stories yet (obituaries at seed time) stays out
    // of the index until it earns content. No thin doorway pages.
    noindex: !hasItems,
  });
}

export default function DailyTopicPage({
  params,
}: {
  params: { topic: string };
}) {
  const topic = resolveTopic(params.topic);
  if (!topic) notFound();
  const items = getDailyByTopic(topic.slug);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <EntitySchema />
      <Breadcrumbs
        items={[
          { name: "Daily News", path: "/daily" },
          { name: topic.label, path: `/daily/topic/${topic.slug}` },
        ]}
      />
      <h1 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        {topic.label}
      </h1>
      <div className="mt-6">
        <AnswerBlock>{topic.blurb}</AnswerBlock>
      </div>
      {items.length === 0 ? (
        <p className="mt-10 rounded-ap border border-line bg-elevated p-6 text-ink-soft">
          No stories in this lane yet. This page joins the index when the
          first story publishes, so the archive never ships an empty doorway
          page.
        </p>
      ) : (
        <ul className="mt-10 space-y-6">
          {items.map((item) => (
            <li
              key={item.slug}
              className="rounded-ap border border-line bg-elevated p-6 shadow-ap"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                {item.date} · Source: {item.sourceName}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-ink">
                <Link href={`/daily/${item.slug}`} className="hover:text-brand">
                  {item.title}
                </Link>
              </h2>
              <p className="mt-2 leading-relaxed text-ink-soft">{item.summary}</p>
            </li>
          ))}
        </ul>
      )}
      <NewsletterBlock />
    </div>
  );
}
