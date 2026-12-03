/**
 * Publishing helpers for the one-page artist website (/sites/<slug>).
 * The EPK engine already escapes every artist input and only emits https
 * hrefs; this sanitizer is the second belt: the served snapshot carries no
 * scripts, no inline handlers and no non-web protocols, and the route adds
 * a locking CSP on top.
 */

/** URL-safe slug from an artist name or a user-chosen slug. */
export function slugifyArtistSite(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "artist";
}

/** True when the slug is safe to interpolate into a PostgREST JSON filter. */
export function isValidSiteSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,59}$/.test(slug);
}

/** Strip active content from generated EPK HTML for public serving. */
export function sanitizeWebsiteHtml(html: string): string {
  let out = html;
  // No scripts of any kind.
  out = out.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "");
  out = out.replace(/<script\b[^>]*\/?>/gi, "");
  // No inline event handlers (onclick=, onerror=, ...).
  out = out.replace(/\s+on[a-z]+\s*=\s*"[^"]*"/gi, "");
  out = out.replace(/\s+on[a-z]+\s*=\s*'[^']*'/gi, "");
  out = out.replace(/\s+on[a-z]+\s*=\s*[^\s>]+/gi, "");
  // Only web-safe protocols in href/src; anything else becomes inert.
  out = out.replace(/(href|src)\s*=\s*"(?!https:\/\/|mailto:|tel:|#|data:image\/)[^"]*"/gi, '$1="#"');
  out = out.replace(/(href|src)\s*=\s*'(?!https:\/\/|mailto:|tel:|#|data:image\/)[^']*'/gi, "$1='#'");
  // No iframes, objects, embeds or forms.
  out = out.replace(/<(iframe|object|embed|form)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
  out = out.replace(/<(iframe|object|embed)\b[^>]*\/?>/gi, "");
  return out;
}

/** The CSP the /sites route serves with the snapshot. */
export const WEBSITE_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src https: data:; font-src data:; media-src https:; base-uri 'none'; form-action 'none'";
