/**
 * Post-auth return destinations ("?next=").
 *
 * Login, signup, Google OAuth, magic links and the email callback all take a
 * `next` value and send the artist there once they are signed in. That value
 * comes from the URL, so it is attacker-controlled: it must only ever point
 * back at a path on this site, never at another origin.
 *
 * safeNext() accepts a same-site path (with its query string and hash kept,
 * so /app/vault/contracts/new?template=split-sheet survives the round trip)
 * and returns the fallback for anything else: absolute URLs, protocol-
 * relative "//host", backslash tricks, javascript:/data: schemes, and paths
 * hiding control characters or whitespace that browsers strip (e.g.
 * "/\t/evil.com" becomes "//evil.com").
 *
 * Safe to import from client and server code (no Node-only APIs).
 */
export const DEFAULT_NEXT = "/app/home";

/** Generous cap: real in-app paths are short; this only bounds abuse. */
export const MAX_NEXT_LENGTH = 512;

const PARSE_BASE = "https://next.invalid";

export function safeNext(value: unknown, fallback: string = DEFAULT_NEXT): string {
  if (typeof value !== "string") return fallback;
  if (value.length === 0 || value.length > MAX_NEXT_LENGTH) return fallback;
  // Must be a root-relative path; "//host" and "/\host" are other origins.
  if (value[0] !== "/" || value[1] === "/" || value[1] === "\\") return fallback;
  if (value.includes("\\")) return fallback;
  // Control characters and whitespace (browsers drop tab/CR/LF inside URLs).
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0020\u007f-\u009f\u2028\u2029]/.test(value)) return fallback;

  let parsed: URL;
  try {
    parsed = new URL(value, PARSE_BASE);
  } catch {
    return fallback;
  }
  if (parsed.origin !== PARSE_BASE) return fallback;

  const result = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  // Re-check the normalized form (dot segments etc. can collapse a path).
  if (!result.startsWith("/") || result.startsWith("//") || result.startsWith("/\\")) return fallback;
  return result;
}

/** The current request's path + query as a login `next`, or the fallback. */
export function nextFromPathAndSearch(
  pathname: string | null | undefined,
  search: string | null | undefined,
  fallback: string = DEFAULT_NEXT,
): string {
  if (!pathname) return fallback;
  const q = search ? (search.startsWith("?") ? search : `?${search}`) : "";
  return safeNext(`${pathname}${q === "?" ? "" : q}`, fallback);
}

/** /login?next=<encoded safe path>. */
export function loginHrefFor(next: unknown, fallback: string = DEFAULT_NEXT): string {
  return `/login?next=${encodeURIComponent(safeNext(next, fallback))}`;
}

/** Request header the middleware sets so server layouts know the original URL. */
export const ORIGINAL_PATH_HEADER = "x-ap-original-path";
