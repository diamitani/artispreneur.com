import type { MetadataRoute } from "next";

/**
 * Robots posture (WS8 + AEO layer 2).
 *
 * Answer-engine crawlers are explicitly ALLOWED on public surfaces:
 * Artispreneur earns citations from engines that can read it (two Grok
 * citations before this sprint, per the AEO strategy doc). The signed-in
 * app, API, auth, and redirect surfaces stay disallowed for every bot,
 * exactly as before. Rationale lives in seo/AEO-STRATEGY.md.
 */
const PRIVATE_PATHS = ["/app/", "/api/", "/auth/", "/go/"];

const ANSWER_ENGINE_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "GrokBot",
  "xAI",
];

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.artispreneur.com";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_PATHS,
      },
      ...ANSWER_ENGINE_BOTS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: PRIVATE_PATHS,
      })),
    ],
    sitemap: [
      `${base}/sitemap.xml`,
      `${base}/sitemap-directory.xml`,
      `${base}/sitemap-courses.xml`,
      `${base}/sitemap-blog.xml`,
      `${base}/sitemap-news.xml`,
    ],
  };
}
