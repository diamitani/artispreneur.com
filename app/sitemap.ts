import type { MetadataRoute } from "next";
import { getCourses, getServiceSlugs } from "@/lib/content";
import { getArticleSlugs, getAllTagSlugs } from "@/lib/articles";
import { EPK_SLUGS } from "@/lib/epk/public-epks";
import { listPublicArtists } from "@/lib/artist-listings";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";
import {
  blogSitemapEntries,
  coursesSitemapEntries,
  directorySitemapEntries,
  newsSitemapEntries,
  pressSitemapEntries,
} from "@/lib/seo/sitemaps";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.artispreneur.com";
  const now = new Date();

  const staticRoutes = [
    "",
    "/academy",
    "/agents",
    "/catalog",
    "/label-os",
    "/marketplace",
    "/directory",
    "/directory/resources",
    "/playbuild",
    "/services",
    "/contracts",
    "/prompts",
    "/free",
    "/start",
    "/pricing",
    "/artist-shop",
    "/signup",
    "/login",
    "/intake",
    "/first-session",
    "/official",
    "/royalty-check",
    "/label",
    "/stagecraft",
    "/venues",
    "/label/entity",
    "/for-managers",
    "/legal/terms",
    "/legal/privacy",
    "/legal/refunds",
    "/terms",
    "/privacy",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  const courses = getCourses().map((c) => ({
    url: `${base}/academy/${c.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));

  const articles = [
    "/academy/articles",
    "/academy/ebooks",
    ...getArticleSlugs().map((s) => `/academy/articles/${s}`),
    ...getAllTagSlugs().map((t) => `/academy/articles/tag/${t}`),
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const services = getServiceSlugs().map((slug) => ({
    url: `${base}/services/${slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));

  const epks = EPK_SLUGS.map((slug) => ({
    url: `${base}/epk/${slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const artists = (ARTIST_DIRECTORY_LISTED ? await listPublicArtists() : []).map((artist) => ({
    url: `${base}/artists/${artist.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.5,
  }));

  const directoryHome = ARTIST_DIRECTORY_LISTED
    ? [{ url: `${base}/artists`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 }]
    : [];

  // WS8 content surfaces, aggregated from the same builders that serve the
  // segmented sitemaps (/sitemap-directory.xml, /sitemap-courses.xml,
  // /sitemap-blog.xml, /sitemap-news.xml). The course entries above already
  // cover /academy + course pages, so the courses segment contributes only
  // its index entry if it is not already present.
  const ws8 = [
    ...directorySitemapEntries(),
    ...coursesSitemapEntries(),
    ...blogSitemapEntries(),
    ...newsSitemapEntries(),
    ...pressSitemapEntries(),
  ]
    .filter((e) => !staticRoutes.some((r) => r.url === e.url))
    .filter((e) => !courses.some((r) => r.url === e.url))
    .map((e) => ({
      url: e.url,
      lastModified: e.lastModified,
      changeFrequency: e.changeFrequency,
      priority: e.priority,
    }));

  return [...staticRoutes, ...directoryHome, ...courses, ...articles, ...services, ...epks, ...artists, ...ws8];
}
