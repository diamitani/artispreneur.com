import { rosterEnabled } from "@/lib/roster/flags";
import type { MetadataRoute } from "next";
import { getCourses, getServiceSlugs } from "@/lib/content";
import { getArticleSlugs, getAllTagSlugs } from "@/lib/articles";
import { NEXT_PRODUCTS } from "@/lib/marketing/next-products";
import { MARKETING_SLUG_MAP } from "@/lib/products";
import { getSkill, getSkills } from "@/lib/skills/catalog";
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
    "/product",
    "/agents",
    "/developers",
    "/solutions",
    "/enterprise",
    "/epks",
    "/register-business",
    "/resources",
    "/about",
    "/careers",
    "/investors",
    "/support",
    "/free-ai-key",
    "/royalty-calculator",
    "/academy",
    "/catalog",
    // /label-os redirects to /for-managers once the roster workspace is on.
    ...(rosterEnabled() ? [] : ["/label-os"]),
    "/marketplace",
    "/directory",
    "/directory/resources",
    "/playbuild",
    "/services",
    "/split-sheets",
    "/prompts",
    "/free",
    "/start",
    "/pricing",
    "/artist-shop",
    "/release-campaign",
    "/all-access",
    "/epk-builder",
    "/directory-download",
    "/intake",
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
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  // Use exactly the same slugs as the public product pages.
  const productPages = NEXT_PRODUCTS.map(({ slug }) => ({
    url: `${base}/products/${slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  // Start / Run / Grow step pages (app/(marketing)/journey/[stage]).
  const journey = ["start", "run", "grow"].map((stage) => ({
    url: `${base}/journey/${stage}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.7,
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

  // One entry per playbook page: legacy marketing slugs that 308 to a skill
  // page (epk-builder → create-an-epk) are listed at their canonical address.
  const canonicalService = (slug: string) => {
    const mapped = MARKETING_SLUG_MAP[slug];
    return mapped && getSkill(mapped) ? mapped : slug;
  };
  const serviceSlugs = Array.from(
    new Set([...getSkills().map((s) => s.slug), ...getServiceSlugs().map(canonicalService)]),
  );
  const services = serviceSlugs.map((slug) => ({
    url: `${base}/services/${slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.5,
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

  return [...staticRoutes, ...productPages, ...journey, ...directoryHome, ...courses, ...articles, ...services, ...artists, ...ws8];
}
