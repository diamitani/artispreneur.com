import type { MetadataRoute } from "next";
import { getCourses, getServiceSlugs } from "@/lib/content";
import { EPK_SLUGS } from "@/lib/epk/sample-artist";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.artispreneur.com";
  const now = new Date();

  const staticRoutes = [
    "",
    "/academy",
    "/directory",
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

  return [...staticRoutes, ...courses, ...services, ...epks];
}
