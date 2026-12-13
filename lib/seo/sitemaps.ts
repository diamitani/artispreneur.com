/**
 * Segmented sitemap entry builders (WS8F technical SEO).
 * app/sitemap.ts aggregates everything; the /sitemap-<surface>.xml route
 * handlers serve one segment each. Only indexable pages appear here:
 * noindexed surfaces (directory entity pages, empty news topics) are
 * excluded by construction.
 */
import { getCourses } from "@/lib/content";
import { BLOG_POSTS, categorySlug, getBlogCategories } from "@/lib/blog/posts";
import { DAILY_ITEMS, DAILY_TOPICS, getDailyByTopic } from "@/lib/daily/news";
import { ALL_DIRECTORY_HUBS, hubPath } from "@/lib/seo/directory-hubs";
import { SITE_URL } from "@/lib/seo/site";
import { PRESS_ARTICLES } from "@/lib/press/articles";
import { LATEST_BRIEF } from "@/lib/press/brief";

export interface SitemapEntry {
  url: string;
  lastModified: Date;
  changeFrequency: "daily" | "weekly" | "monthly";
  priority: number;
}

const now = () => new Date();

export function directorySitemapEntries(): SitemapEntry[] {
  return [
    {
      url: `${SITE_URL}/directory`,
      lastModified: now(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...ALL_DIRECTORY_HUBS.map((h) => ({
      url: `${SITE_URL}${hubPath(h)}`,
      lastModified: now(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}

export function coursesSitemapEntries(): SitemapEntry[] {
  return [
    {
      url: `${SITE_URL}/academy`,
      lastModified: now(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...getCourses().map((c) => ({
      url: `${SITE_URL}/academy/${c.slug}`,
      lastModified: now(),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}

export function blogSitemapEntries(): SitemapEntry[] {
  return [
    {
      url: `${SITE_URL}/blog`,
      lastModified: now(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...getBlogCategories().map((c) => ({
      url: `${SITE_URL}/blog/category/${categorySlug(c)}`,
      lastModified: now(),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...BLOG_POSTS.map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: new Date(`${p.date}T12:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}

export function pressSitemapEntries(): SitemapEntry[] {
  return [
    {
      url: `${SITE_URL}/press`,
      lastModified: now(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...PRESS_ARTICLES.map((a) => ({
      url: `${SITE_URL}/press/${a.slug}`,
      lastModified: new Date(`${a.date}T12:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    {
      url: `${SITE_URL}${LATEST_BRIEF.path}`,
      lastModified: new Date(`${LATEST_BRIEF.date}T12:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
  ];
}

export function newsSitemapEntries(): SitemapEntry[] {
  const topics = DAILY_TOPICS.filter(
    (t) => getDailyByTopic(t.slug).length > 0,
  ).map((t) => ({
    url: `${SITE_URL}/daily/topic/${t.slug}`,
    lastModified: now(),
    changeFrequency: "daily" as const,
    priority: 0.6,
  }));
  return [
    {
      url: `${SITE_URL}/daily`,
      lastModified: now(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/daily/archive`,
      lastModified: now(),
      changeFrequency: "daily",
      priority: 0.5,
    },
    ...topics,
    ...DAILY_ITEMS.map((i) => ({
      url: `${SITE_URL}/daily/${i.slug}`,
      lastModified: new Date(`${i.date}T12:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}

export function entriesToXml(entries: SitemapEntry[]): string {
  const body = entries
    .map(
      (e) => `  <url>
    <loc>${e.url}</loc>
    <lastmod>${e.lastModified.toISOString()}</lastmod>
    <changefreq>${e.changeFrequency}</changefreq>
    <priority>${e.priority.toFixed(1)}</priority>
  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`;
}

export function xmlResponse(entries: SitemapEntry[]): Response {
  return new Response(entriesToXml(entries), {
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
}
