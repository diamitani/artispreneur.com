import type { MetadataRoute } from "next";
import { getCourses, getServiceSlugs } from "@/lib/content";
import { EPK_SLUGS } from "@/lib/epk/sample-artist";
import { listPublicArtists } from "@/lib/artist-listings";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.artispreneur.com";
  const now = new Date();

  const staticRoutes = [
    "",
    "/academy",
    "/directory",
    "/artists",
    "/services",
    "/prompts",
    "/free",
    "/start",
    "/pricing",
    "/signup",
    "/login",
    "/intake",
    "/first-session",
    "/label",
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

  const courses = getCourses().map((c) => ({
    url: `${base}/academy/${c.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.5,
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

  const artists = (await listPublicArtists()).map((artist) => ({
    url: `${base}/artists/${artist.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.5,
  }));

  return [...staticRoutes, ...courses, ...services, ...epks, ...artists];
}
