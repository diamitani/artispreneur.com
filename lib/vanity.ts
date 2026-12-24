/**
 * Vanity profile URLs (Patrick, 2026-10-23): /@<slug> and /<slug> at the
 * site root resolve to the artist profile page at /artists/<slug>, which
 * stays the working route underneath (existing links, EPK registry).
 * The vanity URL is the public face and the canonical (the profile
 * route's metadata points canonical + OG url at /@<slug>).
 *
 * Collision safety is the whole job of this module:
 * - Only a single path segment (optionally @-prefixed) can be a vanity
 *   slug. Anything with a dot (favicon.ico, robots.txt, sitemap.xml,
 *   static files) or a second segment is never rewritten.
 * - Every real top-level route segment is RESERVED (built from the app
 *   tree, and a test re-derives the list from the tree so a new route
 *   that forgets to reserve itself fails CI). Static/explicit routes
 *   also win by framework precedence; the middleware only rewrites
 *   what this module approves.
 * - A miss is a REAL 404: the rewrite lands on /artists/<slug>, whose
 *   page calls notFound() when no listing and no seed exists. There is
 *   no soft-404 profile shell.
 *
 * Pure and edge-safe: middleware imports this; it must never grow a
 * server-only dependency.
 */

/** Top-level route segments that a vanity slug may never shadow. */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  // App tree roots and infrastructure
  "a2a", "api", "app", "auth", "admin", "connect", "dev-preview", "economy", "go", "mcp", "ref",
  "epk", "fonts", "_next", "static", "public", "seo", "settings", "news", "learn",
  // Marketing routes (app/(marketing) children)
  "about", "careers", "epks", "investors", "investirs", "product", "products", "solutions",
  "academy", "agents", "catalog", "artist", "artist-shop", "artists", "audit", "billing", "blog", "contracts",
  "daily", "developers", "directory", "enterprise", "first-session", "for-managers",
  "free", "free-ai-key", "intake", "label", "label-os", "legal", "login",
  "marketplace", "mission", "oauth", "official", "points-and-referrals",
  "playbuild", "press", "pricing", "privacy", "prompts", "quiz", "recover", "resources", "royalty-check", "royalty-calculator",
  "services", "shop", "signup", "sites", "split-sheets", "stagecraft", "start", "support", "terms", "tools",
  "venues", "worth", "journey",
  // Campaign landing pages (Dec 2026)
  "release-campaign", "all-access", "epk-builder", "directory-download", "talent-index", "register-business",
]);

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-_]*$/;

export function isVanitySlug(segment: string): boolean {
  return SLUG_PATTERN.test(segment) && !RESERVED_SLUGS.has(segment);
}

/**
 * Map a request pathname to its profile rewrite target, or null when
 * the path is not a vanity profile URL. "/@pat-dia" and "/pat-dia"
 * both return "/artists/pat-dia".
 */
export function vanityTargetForPath(pathname: string): string | null {
  if (!pathname || pathname === "/") return null;
  let segment: string;
  if (pathname.startsWith("/@")) {
    segment = pathname.slice(2);
  } else if (pathname.startsWith("/")) {
    segment = pathname.slice(1);
  } else {
    return null;
  }
  if (!segment || segment.includes("/") || segment.includes(".")) return null;
  const slug = segment.toLowerCase();
  if (!isVanitySlug(slug)) return null;
  return `/artists/${slug}`;
}
