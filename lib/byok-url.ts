/**
 * Pure SSRF guard for user-supplied BYOK base URLs (F6).
 *
 * No imports, no I/O: every export is a deterministic function of its
 * arguments so tests/byok/ssrf.test.ts can exercise the whole policy
 * without network access. lib/byok.ts wires this into testByokKey /
 * buildByokModel, and the /api/byok routes validate with it before any
 * URL is stored or fetched.
 *
 * Policy
 * - Remote hosts: https only.
 * - Private / loopback / link-local / reserved targets are rejected,
 *   whether written as IPv4 literals (10.0.0.0/8, 172.16.0.0/12,
 *   192.168.0.0/16, 127.0.0.0/8, 169.254.0.0/16, 0.0.0.0/8,
 *   100.64.0.0/10, multicast/reserved 224.0.0.0/4 + 240.0.0.0/4),
 *   IPv6 literals (::1, ::, fc00::/7, fe80::/10, plus IPv4-mapped
 *   ::ffff:a.b.c.d forms re-checked as IPv4), inet_aton shorthand
 *   (127.1, 2130706433, 0x7f000001 — the WHATWG URL parser already
 *   normalizes these, and this module re-checks them anyway), or
 *   well-known local hostnames (localhost, *.localhost, *.local,
 *   *.internal, *.home.arpa).
 * - ONE intentional exception: provider "ollama" may use http (or https)
 *   to a loopback host (localhost / 127.0.0.0/8 / ::1) on the standard
 *   Ollama port 11434 only. Ollama runs on the artist's own machine; a
 *   server-side fetch can only reach it via a tunnel, which is the
 *   documented product behavior. The port restriction keeps the
 *   exception from probing other loopback services. 0.0.0.0 is NOT
 *   part of the exception: connecting to it reaches the local machine
 *   on Linux, so it stays blocked for every provider.
 * - Embedded credentials (user:pass@host) are rejected.
 *
 * Known limitation: this module validates the literal host only. A
 * public hostname can still resolve (or re-resolve, DNS rebinding) to a
 * private address. testByokKey adds a best-effort DNS pre-check on top
 * of this (see lib/byok.ts); fully closing rebinding would require
 * pinning the validated IP through the fetch, which fetch() cannot do.
 */

export type ByokUrlValidation =
  | { ok: true; url: string }
  | { ok: false; reason: string };

/** Strip URL decorations that do not change which host is meant. */
function normalizeHost(hostname: string): string {
  let host = hostname.trim().toLowerCase();
  if (host.startsWith("[") && host.endsWith("]")) host = host.slice(1, -1);
  if (host.endsWith(".")) host = host.slice(0, -1);
  return host;
}

/**
 * Parse an IPv4 literal, including inet_aton shorthand forms
 * (1-4 dot-separated parts, decimal / octal / hex parts, where the last
 * part spans the remaining bytes). Returns [a, b, c, d] or null when the
 * string is not an IPv4 literal.
 */
export function parseIpv4(hostname: string): [number, number, number, number] | null {
  const host = normalizeHost(hostname);
  if (!/^[0-9a-fx.]+$/i.test(host) || host.includes(":")) return null;
  const parts = host.split(".");
  if (parts.length < 1 || parts.length > 4 || parts.some((p) => p === "")) return null;
  const values: number[] = [];
  for (const part of parts) {
    let value: number;
    if (/^0x[0-9a-f]+$/i.test(part)) value = parseInt(part, 16);
    else if (/^0[0-7]+$/.test(part)) value = parseInt(part, 8);
    else if (/^(0|[1-9][0-9]*)$/.test(part)) value = parseInt(part, 10);
    else return null;
    if (!Number.isFinite(value) || value < 0) return null;
    values.push(value);
  }
  // inet_aton: leading parts are single bytes; the last part fills the rest.
  for (let i = 0; i < values.length - 1; i++) if (values[i] > 255) return null;
  const last = values[values.length - 1];
  const lastMax = 256 ** (5 - values.length) - 1;
  if (last > lastMax) return null;
  let addr = last;
  for (let i = 0; i < values.length - 1; i++) addr += values[i] * 256 ** (3 - i);
  return [
    Math.floor(addr / 256 ** 3) % 256,
    Math.floor(addr / 256 ** 2) % 256,
    Math.floor(addr / 256) % 256,
    addr % 256,
  ];
}

/** Is this IPv4 address private, loopback, link-local, or reserved? */
export function isPrivateIpv4(octets: readonly number[]): boolean {
  const [a, b] = octets;
  if (a === 0) return true; // 0.0.0.0/8 "this network" (0.0.0.0 reaches localhost on Linux)
  if (a === 10) return true; // 10.0.0.0/8 private
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local (cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT shared space
  if (a >= 224) return true; // 224.0.0.0/4 multicast + 240.0.0.0/4 reserved
  return false;
}

/** Expand an IPv6 literal to 8 hextets (dotted-IPv4 tail supported), or null. */
export function expandIpv6(hostname: string): number[] | null {
  let host = normalizeHost(hostname);
  if (!host.includes(":")) return null;
  if (host.includes("%")) return null; // zone ids are interface-local; rejected by caller
  // A dotted tail (::ffff:127.0.0.1) counts as the last two hextets.
  const tailMatch = host.match(/(\d+\.\d+\.\d+\.\d+)$/);
  let tail: number[] = [];
  if (tailMatch) {
    const v4 = parseIpv4(tailMatch[1]);
    if (!v4) return null;
    tail = [(v4[0] << 8) | v4[1], (v4[2] << 8) | v4[3]];
    host = host.slice(0, host.length - tailMatch[1].length);
    if (host.endsWith(":")) host = host.slice(0, -1);
    if (host === "") host = ":";
  }
  const halves = host.split("::");
  if (halves.length > 2) return null;
  const parseSide = (side: string): number[] | null => {
    if (side === "") return [];
    const out: number[] = [];
    for (const piece of side.split(":")) {
      if (!/^[0-9a-f]{1,4}$/.test(piece)) return null;
      out.push(parseInt(piece, 16));
    }
    return out;
  };
  const left = parseSide(halves[0]);
  if (!left) return null;
  if (halves.length === 1) {
    const all = [...left, ...tail];
    return all.length === 8 ? all : null;
  }
  const right = parseSide(halves[1]);
  if (!right) return null;
  const missing = 8 - (left.length + right.length + tail.length);
  if (missing < 0) return null;
  return [...left, ...new Array<number>(missing).fill(0), ...right, ...tail];
}

/** Is this IPv6 literal loopback, unspecified, ULA, or link-local? */
export function isPrivateIpv6(hostname: string): boolean {
  const host = normalizeHost(hostname);
  if (host.includes("%")) return true; // zone id => interface-local address
  const h = expandIpv6(host);
  if (!h) return false; // not an IPv6 literal at all
  if (h.every((x) => x === 0)) return true; // :: unspecified
  if (h.slice(0, 7).every((x) => x === 0) && h[7] === 1) return true; // ::1 loopback
  // IPv4-mapped ::ffff:a.b.c.d — judge the embedded IPv4 address.
  if (h.slice(0, 5).every((x) => x === 0) && h[5] === 0xffff) {
    return isPrivateIpv4([h[6] >> 8, h[6] & 0xff, h[7] >> 8, h[7] & 0xff]);
  }
  if (h[0] >= 0xfc00 && h[0] <= 0xfdff) return true; // fc00::/7 unique-local
  if (h[0] >= 0xfe80 && h[0] <= 0xfebf) return true; // fe80::/10 link-local
  if (h[0] >= 0xff00) return true; // ff00::/8 multicast
  return false;
}

/** Hostnames that name the local machine / local network without DNS. */
export function isLocalHostname(hostname: string): boolean {
  const host = normalizeHost(hostname);
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "ip6-localhost" ||
    host === "ip6-loopback" ||
    host.endsWith(".local") || // mDNS
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  );
}

/** Loopback only (the Ollama exception): localhost names, 127.0.0.0/8, ::1. */
export function isLoopbackHost(hostname: string): boolean {
  const host = normalizeHost(hostname);
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (host === "ip6-localhost" || host === "ip6-loopback") return true;
  const v4 = parseIpv4(host);
  if (v4) return v4[0] === 127;
  const h = expandIpv6(host);
  if (h) return h.slice(0, 7).every((x) => x === 0) && h[7] === 1;
  return false;
}

/** True when the host is an IP literal (v4 or v6), not a DNS name. */
export function isIpLiteral(hostname: string): boolean {
  const host = normalizeHost(hostname);
  return parseIpv4(host) !== null || host.includes(":");
}

/**
 * True when a host (literal or well-known local name) points at a
 * private / loopback / link-local / reserved target. For DNS names this
 * is necessarily a literal-only check — see the module header.
 */
export function isPrivateOrReservedHost(hostname: string): boolean {
  const host = normalizeHost(hostname);
  const v4 = parseIpv4(host);
  if (v4) return isPrivateIpv4(v4);
  if (host.includes(":")) return isPrivateIpv6(host);
  return isLocalHostname(host);
}

/**
 * Validate a user-supplied BYOK base URL for the given provider.
 * Returns the normalized URL on success; `reason` is for server-side
 * logs/tests only — API responses must stay generic (status oracle).
 */
export function validateByokBaseUrl(raw: unknown, providerId: string): ByokUrlValidation {
  if (typeof raw !== "string" || raw.trim() === "") return { ok: false, reason: "empty" };
  const input = raw.trim();
  if (input.length > 300) return { ok: false, reason: "too-long" };
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return { ok: false, reason: "unparseable" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, reason: "unsupported-protocol" };
  }
  if (url.username || url.password) return { ok: false, reason: "embedded-credentials" };
  const host = normalizeHost(url.hostname);
  if (!host) return { ok: false, reason: "missing-host" };

  // Intentional exception (see header): Ollama on the artist's own
  // machine may be http and loopback, on the standard Ollama port only
  // (11434). Restricting the port keeps the exception from becoming a
  // general loopback probe of whatever else the server can reach.
  // Every other local target — and loopback for every other provider —
  // is rejected.
  if (providerId === "ollama" && isLoopbackHost(host)) {
    const port = url.port === "" ? (url.protocol === "https:" ? 443 : 80) : Number(url.port);
    if (port !== 11434) return { ok: false, reason: "private-host" };
    return { ok: true, url: url.href.replace(/\/$/, "") };
  }
  if (isPrivateOrReservedHost(host)) return { ok: false, reason: "private-host" };
  if (url.protocol !== "https:") return { ok: false, reason: "http-not-allowed" };
  return { ok: true, url: url.href.replace(/\/$/, "") };
}
