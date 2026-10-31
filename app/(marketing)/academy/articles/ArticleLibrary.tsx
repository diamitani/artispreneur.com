"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import {
  CONTENT_TYPES,
  formatArticleDate,
  tagSlug,
  type Article,
  type ArticleType,
} from "@/lib/articles";

interface ArticleLibraryProps {
  articles: Article[];
  topicTags: string[];
}

type TypeFilter = "all" | ArticleType;

const EMPTY_LANE_COPY: Record<ArticleType, { title: string; body: string }> = {
  article: { title: "", body: "" },
  tutorial: {
    title: "Tutorials are on the way",
    body: "Step-by-step build guides for the music business are coming to the library. The 17 course articles below are the foundation — check back soon.",
  },
  news: {
    title: "Music business news is on the way",
    body: "Deal news, royalty shifts, and industry moves that affect independent artists will land here. The 17 course articles below are live now — check back soon.",
  },
  "current-event": {
    title: "Current events coverage is on the way",
    body: "Timely explainers on what's happening in the industry right now will live here. The 17 course articles below are the foundation — check back soon.",
  },
};

function ArticleCard({ article }: { article: Article }) {
  return (
    <article className="flex flex-col rounded-ap border border-line bg-card p-6 shadow-ap transition-shadow hover:shadow-ap-lg">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">
          {article.typeLabel.slice(0, -1)}
        </span>
        {article.tags.slice(0, 2).map((t) => (
          <Link
            key={t}
            href={`/academy/articles/tag/${tagSlug(t)}`}
            className="rounded-full border border-line bg-elevated px-3 py-1 text-xs font-medium text-ink-soft hover:border-brand hover:text-brand"
          >
            {t}
          </Link>
        ))}
      </div>
      <h3 className="mt-4 font-display text-xl font-bold leading-snug text-ink">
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

export function ArticleLibrary({ articles, topicTags }: ArticleLibraryProps) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [topicFilter, setTopicFilter] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return articles.filter((a) => {
      if (typeFilter !== "all" && a.type !== typeFilter) return false;
      if (topicFilter && !a.tags.some((t) => tagSlug(t) === tagSlug(topicFilter)))
        return false;
      return true;
    });
  }, [articles, typeFilter, topicFilter]);

  const counts = useMemo(() => {
    const c: Record<TypeFilter, number> = { all: articles.length } as Record<
      TypeFilter,
      number
    >;
    for (const t of CONTENT_TYPES) {
      c[t.value] = articles.filter((a) => a.type === t.value).length;
    }
    return c;
  }, [articles]);

  const activeType = typeFilter === "all" ? null : typeFilter;
  const emptyCopy = activeType ? EMPTY_LANE_COPY[activeType] : null;

  return (
    <div>
      {/* Content-type lanes */}
      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Content type"
      >
        {[{ value: "all" as TypeFilter, label: "Everything" }].map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={typeFilter === t.value}
            onClick={() => setTypeFilter(t.value)}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
              typeFilter === t.value
                ? "bg-ink text-white"
                : "border border-line bg-card text-ink-soft hover:border-ink",
            )}
          >
            {t.label}
            <span className="ml-2 text-xs font-medium opacity-70">
              {counts[t.value]}
            </span>
          </button>
        ))}
        {CONTENT_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={typeFilter === t.value}
            onClick={() => setTypeFilter(t.value)}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
              typeFilter === t.value
                ? "bg-brand text-white"
                : "border border-line bg-card text-ink-soft hover:border-brand hover:text-brand",
            )}
          >
            {t.label}
            <span className="ml-2 text-xs font-medium opacity-70">
              {counts[t.value]}
            </span>
          </button>
        ))}
      </div>

      {/* Topic tags */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
          Topics
        </span>
        {topicTags.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopicFilter(topicFilter === t ? null : t)}
            aria-pressed={topicFilter === t}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              topicFilter === t
                ? "bg-gold text-ink"
                : "border border-line bg-elevated text-ink-soft hover:border-gold",
            )}
          >
            {t}
          </button>
        ))}
        {topicFilter && (
          <button
            type="button"
            onClick={() => setTopicFilter(null)}
            className="text-xs font-semibold text-brand hover:underline"
          >
            Clear topic
          </button>
        )}
      </div>

      {/* Results */}
      {filtered.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((a) => (
            <ArticleCard key={a.slug} article={a} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-ap border border-dashed border-line bg-elevated p-10 text-center">
          <p className="font-display text-xl font-bold text-ink">
            {topicFilter
              ? `Nothing tagged "${topicFilter}" in this lane yet`
              : emptyCopy?.title}
          </p>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
            {topicFilter
              ? "Try a different topic, or browse everything."
              : emptyCopy?.body}
          </p>
          <button
            type="button"
            onClick={() => {
              setTypeFilter("all");
              setTopicFilter(null);
            }}
            className="mt-5 text-sm font-semibold text-brand hover:underline"
          >
            Browse everything
          </button>
        </div>
      )}
    </div>
  );
}
