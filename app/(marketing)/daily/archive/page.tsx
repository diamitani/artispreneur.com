import Link from "next/link";
import {
  AnswerBlock,
  Breadcrumbs,
  EntitySchema,
} from "@/components/content/blocks";
import { NewsletterBlock } from "@/components/content/NewsletterBlock";
import { DAILY_ITEMS } from "@/lib/daily/news";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Archive | Artist Daily News",
  description:
    "Every Artist Daily News story on Artispreneur, by date, with original commentary and named sources.",
  path: "/daily/archive",
});

export default function DailyArchivePage() {
  const items = [...DAILY_ITEMS].sort((a, b) => (a.date < b.date ? 1 : -1));
  const byMonth = new Map<string, typeof items>();
  for (const item of items) {
    const key = item.date.slice(0, 7);
    byMonth.set(key, [...(byMonth.get(key) ?? []), item]);
  }
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <EntitySchema />
      <Breadcrumbs
        items={[
          { name: "Daily News", path: "/daily" },
          { name: "Archive", path: "/daily/archive" },
        ]}
      />
      <h1 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        News archive
      </h1>
      <div className="mt-6">
        <AnswerBlock>
          The Artist Daily News archive lists every story published in the
          in-site edition, newest first, grouped by month. Each story keeps
          its original commentary, its named source, and its practical next
          step, so an older story stays useful long after its news day.
        </AnswerBlock>
      </div>
      {Array.from(byMonth.entries()).map(([month, monthItems]) => (
        <section key={month} className="mt-10">
          <h2 className="font-display text-2xl font-bold text-ink">{month}</h2>
          <ul className="mt-4 space-y-3">
            {monthItems.map((item) => (
              <li key={item.slug}>
                <Link
                  href={`/daily/${item.slug}`}
                  className="block rounded-ap border border-line bg-elevated p-4 font-medium text-ink transition hover:border-brand"
                >
                  {item.title}
                  <span className="mt-1 block text-sm font-normal text-ink-soft">
                    {item.date} · {item.topicLabel} · Source: {item.sourceName}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <NewsletterBlock />
    </div>
  );
}
