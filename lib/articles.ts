/**
 * Academy Articles content model + data loaders.
 *
 * The article library lives under Academy at /academy/articles and is the
 * Academy's broader content hub: course write-ups today, tutorials, music
 * news, and current events later.
 *
 * ADDING A NEW POST = adding one markdown file to data/articles/<slug>.md
 * with frontmatter — no code changes needed. Format:
 *
 *   ---
 *   title: "My New Tutorial"
 *   description: "One-sentence summary for cards and SEO."
 *   date: "2026-11-05"              # ISO editorial date, America/Chicago
 *   type: tutorial                  # article | tutorial | news | current-event
 *   tags: Distribution, DSPs        # topic tags (content-type tag is automatic)
 *   courseSlug: how-to-distribute-your-music   # optional: renders the course's
 *                                              # written lesson as the body
 *   ---
 *   Full markdown body goes here. When the body is empty and courseSlug is
 *   set, the article renders the course's written lesson from
 *   data/lessons/<courseSlug>.md.
 */

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { getLessonGuide } from "./content";

export type ArticleType = "article" | "tutorial" | "news" | "current-event";

/** Content-type tags (Patrick's taxonomy). Every article carries its type as a tag. */
export const CONTENT_TYPES: { value: ArticleType; label: string }[] = [
  { value: "article", label: "Articles" },
  { value: "tutorial", label: "Tutorials" },
  { value: "news", label: "News" },
  { value: "current-event", label: "Current Events" },
];

export const ARTICLE_AUTHOR = "Patrick Diamitani";

export interface Article {
  slug: string;
  title: string;
  description: string;
  /** ISO date, America/Chicago editorial date. */
  date: string;
  type: ArticleType;
  /** Display label for the content type, e.g. "Articles". */
  typeLabel: string;
  /** Topic tags from frontmatter (display form). */
  tags: string[];
  /** All tags including the content-type tag. */
  allTags: string[];
  courseSlug?: string;
  /** Renderable markdown body. */
  body: string;
  readingMinutes: number;
}

function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  const data: Record<string, string> = {};
  let body = raw;
  if (raw.startsWith("---")) {
    const end = raw.indexOf("\n---", 3);
    if (end !== -1) {
      const fm = raw.slice(3, end).trim();
      body = raw.slice(end + 4).trim();
      for (const line of fm.split("\n")) {
        const idx = line.indexOf(":");
        if (idx === -1) continue;
        const key = line.slice(0, idx).trim();
        let value = line.slice(idx + 1).trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        data[key] = value;
      }
    }
  }
  return { data, body };
}

function typeLabelOf(type: ArticleType): string {
  return CONTENT_TYPES.find((t) => t.value === type)?.label ?? "Articles";
}

/** Drop a leading italic tagline line (e.g. the lesson archive's kicker). */
function cleanLessonBody(md: string): string {
  const lines = md.split("\n");
  while (lines.length && lines[0].trim() === "") lines.shift();
  if (lines.length && /^\*[^*\n]+\*$/.test(lines[0].trim())) lines.shift();
  return lines.join("\n").trim();
}

function readingMinutesOf(md: string): number {
  const words = md.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

let cache: Article[] | null = null;

export function getArticles(): Article[] {
  if (cache) return cache;
  const dir = join(process.cwd(), "data", "articles");
  const files = existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith(".md")).sort()
    : [];
  const articles: Article[] = [];
  for (const file of files) {
    const slug = file.replace(/\.md$/, "");
    const raw = readFileSync(join(dir, file), "utf-8");
    const { data, body } = parseFrontmatter(raw);
    const type = (data.type as ArticleType) || "article";
    const typeLabel = typeLabelOf(type);
    const tags = (data.tags ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const courseSlug = data.courseSlug?.trim() || undefined;
    let articleBody = body.trim();
    if (!articleBody && courseSlug) {
      const lesson = getLessonGuide(courseSlug);
      if (lesson) articleBody = cleanLessonBody(lesson);
    }
    articles.push({
      slug,
      title: data.title?.trim() || slug,
      description: data.description?.trim() || "",
      date: data.date?.trim() || "2026-10-30",
      type,
      typeLabel,
      tags,
      allTags: [typeLabel, ...tags],
      courseSlug,
      body: articleBody,
      readingMinutes: readingMinutesOf(articleBody),
    });
  }
  articles.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title)));
  cache = articles;
  return articles;
}

export function getArticle(slug: string): Article | undefined {
  return getArticles().find((a) => a.slug === slug);
}

export function getArticleSlugs(): string[] {
  return getArticles().map((a) => a.slug);
}

/** URL-safe tag slug, e.g. "Branding & EPK" -> "branding-epk". */
export function tagSlug(tag: string): string {
  return tag
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-");
}

/** Unique topic tags across all articles, sorted. */
export function getAllTopicTags(): string[] {
  const seen = new Map<string, string>();
  for (const a of getArticles()) {
    for (const t of a.tags) {
      const s = tagSlug(t);
      if (!seen.has(s)) seen.set(s, t);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

/** All tag slugs incl. content-type tags, for static params. */
export function getAllTagSlugs(): string[] {
  const slugs = new Set<string>();
  for (const t of CONTENT_TYPES) slugs.add(tagSlug(t.label));
  for (const t of getAllTopicTags()) slugs.add(tagSlug(t));
  return Array.from(slugs);
}

/** Display label for a tag slug, or null when unknown. */
export function tagLabel(tag: string): string | null {
  for (const t of CONTENT_TYPES) {
    if (tagSlug(t.label) === tag) return t.label;
  }
  for (const t of getAllTopicTags()) {
    if (tagSlug(t) === tag) return t;
  }
  return null;
}

export function isContentTypeTag(tag: string): boolean {
  return CONTENT_TYPES.some((t) => tagSlug(t.label) === tag);
}

/** Articles matching a tag slug (topic tag or content-type tag). */
export function articlesByTag(tag: string): Article[] {
  const articles = getArticles();
  const ct = CONTENT_TYPES.find((t) => tagSlug(t.label) === tag);
  if (ct) return articles.filter((a) => a.type === ct.value);
  return articles.filter((a) => a.tags.some((t) => tagSlug(t) === tag));
}

export function getRelatedArticles(article: Article, count = 3): Article[] {
  const rest = getArticles().filter((a) => a.slug !== article.slug);
  const scored = rest.map((a) => {
    let score = 0;
    if (a.type === article.type) score += 2;
    const shared = a.tags.filter((t) =>
      article.tags.some((ot) => tagSlug(ot) === tagSlug(t)),
    ).length;
    score += shared;
    return { a, score };
  });
  scored.sort((x, y) => y.score - x.score || x.a.title.localeCompare(y.a.title));
  return scored.slice(0, count).map((s) => s.a);
}

/** "2026-10-30" -> "October 30, 2026" (fixed editorial date, no tz drift). */
export function formatArticleDate(iso: string): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${months[m - 1]} ${d}, ${y}`;
}
