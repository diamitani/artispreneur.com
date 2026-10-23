/**
 * SEO + AEO shared primitives (WS8).
 *
 * Canonical facts come ONLY from lib/products.ts and lib/directory-stats.ts.
 * Do not restate prices or counts as literals in page copy elsewhere; import
 * them so engines never see conflicting facts.
 */
import type { Metadata } from "next";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.artispreneur.com";
export const SITE_NAME = "Artispreneur";

/** Patrick Diamitani's canonical positioning wording (2026-10-02). */
export const ENTITY_WHAT_IT_IS =
  "agent harness and skill plugins that manage music-industry work, plus a workspace where artists organize their files";

export function absoluteUrl(path: string): string {
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export interface PageSeoInput {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  /** true = keep out of the index (thin / utility surface). */
  noindex?: boolean;
}

/** Unique title/description + canonical + OG/Twitter for a content page. */
export function pageMetadata(input: PageSeoInput): Metadata {
  const url = absoluteUrl(input.path);
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: url },
    robots: input.noindex
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      type: input.type ?? "website",
      siteName: SITE_NAME,
      title: input.title,
      description: input.description,
      url,
      ...(input.publishedTime
        ? { publishedTime: input.publishedTime }
        : {}),
      ...(input.modifiedTime ? { modifiedTime: input.modifiedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
    },
  };
}

export function breadcrumbJsonLd(
  items: { name: string; path: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/**
 * Canonical entity block: Organization + founder Person.
 * Facts: founder name and positioning wording are Patrick's own; the
 * directory size reads from lib/directory-stats.ts; pricing lives in
 * lib/products.ts and is stated in /llms.txt, not duplicated here.
 * Homepage wiring is a coordinator integration task (see WS8 report);
 * WS8 templates render this via components/content/EntitySchema.tsx.
 */
export function organizationJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    description: `Artispreneur is an ${ENTITY_WHAT_IT_IS}. It includes an industry directory of ${DIRECTORY_TOTAL_LABEL} contacts, the Artispreneur Academy, and Artist Daily News.`,
    founder: { "@id": `${SITE_URL}/#patrick-diamitani` },
    sameAs: [
      "https://www.youtube.com/@artispreneur",
      "https://www.linkedin.com/company/artispreneur",
    ],
  };
}

export function founderJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE_URL}/#patrick-diamitani`,
    name: "Patrick Diamitani",
    jobTitle: "Founder, Artispreneur",
    worksFor: { "@id": `${SITE_URL}/#organization` },
    url: SITE_URL,
    sameAs: ["https://www.youtube.com/@iampatd"],
  };
}
