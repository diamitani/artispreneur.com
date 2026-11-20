/** Server-side HTTPS requests to user-selected endpoints. DNS is checked and pinned at connect time. */
import "server-only";
import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { isIP } from "node:net";

export function isPublicIp(address: string): boolean {
  const family = isIP(address);
  if (family === 4) {
    const octets = address.split(".").map(Number);
    const [a, b, c] = octets;
    // IANA special/reserved ranges, including documentation, multicast and CGNAT.
    if (a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 0 || b === 168 || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113)) return false;
    return true;
  }
  if (family === 6) {
    const normalized = address.toLowerCase();
    // Node normalizes addresses from DNS. Mapped IPv4 addresses must obey IPv4 rules.
    const mapped = /::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(normalized);
    if (mapped) return isPublicIp(mapped[1]);
    if (normalized === "::" || normalized === "::1") return false;
    // Only global unicast 2000::/3, excluding 6to4 tunnels (2002::/16) and the 2001::
    // special-purpose blocks: 2001::/23 (Teredo, benchmarking, ORCHID...) and 2001:db8::/32
    // (documentation). Other 2001: space is ordinary routable RIR allocation (Google uses
    // 2001:4860::/32), so it must stay reachable.
    const parts = normalized.split(":");
    const first = parseInt(parts[0] || "0", 16);
    if (first < 0x2000 || first > 0x3fff || first === 0x2002) return false;
    if (first === 0x2001) {
      const second = parseInt(parts[1] || "0", 16);
      if (second < 0x0200 || second === 0x0db8) return false;
    }
    return true;
  }
  return false;
}

/**
 * DNS lookup that always answers with the one vetted address. Node 20+ calls
 * lookup with { all: true } (autoSelectFamily) and expects an array back; older
 * call shapes expect (err, address, family). Answer both, or the request fails
 * with "Invalid IP address: undefined".
 */
export function pinnedLookup(pinned: { address: string; family: number }) {
  return (
    _hostname: string,
    opts: { all?: boolean } | undefined,
    callback: (err: Error | null, address: unknown, family?: number) => void
  ): void => {
    if (opts && opts.all) callback(null, [{ address: pinned.address, family: pinned.family }]);
    else callback(null, pinned.address, pinned.family);
  };
}

/**
 * Try IPv4 first. Serverless hosts (Vercel) usually have no outbound IPv6, so a
 * pinned IPv6 answer would hang or fail even though the host is reachable.
 */
export function orderAddresses<T extends { family: number }>(addresses: T[]): T[] {
  return [...addresses].sort((a, b) => (a.family === 4 ? 0 : 1) - (b.family === 4 ? 0 : 1));
}

export interface SafeRemoteResponse { finalUrl?: string; status: number; headers: Record<string, string | string[] | undefined>; body: Buffer }

export async function safeRemoteFetch(raw: string, options: {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
  maxBytes?: number;
  maxRedirects?: number;
  allowedHost?: (hostname: string) => boolean;
} = {}): Promise<SafeRemoteResponse> {
  let current = raw;
  const maxBytes = options.maxBytes ?? 1024 * 1024;
  for (let hop = 0; hop <= (options.maxRedirects ?? 3); hop++) {
    const url = new URL(current);
    if (url.protocol !== "https:" || url.username || url.password || url.port && url.port !== "443" ||
      !url.hostname || isIP(url.hostname.replace(/^\[|\]$/g, "")) ||
      options.allowedHost && !options.allowedHost(url.hostname.toLowerCase())) {
      throw new Error("Unsafe remote URL");
    }
    const addresses = await lookup(url.hostname, { all: true, verbatim: true });
    if (!addresses.length || addresses.some((entry) => !isPublicIp(entry.address))) {
      throw new Error(`Remote host has non-public IP address (${addresses.find((entry) => !isPublicIp(entry.address))?.address ?? "unknown"})`);
    }
    // Pin a vetted DNS answer; https.request keeps SNI and certificate verification on the hostname.
    // Every address was already checked as public. Try them in order (IPv4 first) and
    // only move on when a connection fails, never after a response has started.
    const send = (pinned: { address: string; family: number }) =>
      new Promise<SafeRemoteResponse>((resolve, reject) => {
        const req = request(url, {
          method: options.method || "GET",
          headers: options.headers,
          timeout: 10000,
          lookup: pinnedLookup(pinned) as never,
        }, (res) => {
          const chunks: Buffer[] = [];
          let size = 0;
          res.on("data", (chunk: Buffer) => {
            size += chunk.length;
            if (size > maxBytes) { req.destroy(new Error("Remote response too large")); return; }
            chunks.push(chunk);
          });
          res.on("end", () => resolve({ status: res.statusCode || 0, headers: res.headers, body: Buffer.concat(chunks) }));
          res.on("error", reject);
        });
        req.on("timeout", () => req.destroy(new Error("Remote request timed out")));
        req.on("error", reject);
        req.end(options.body);
      });

    let result: SafeRemoteResponse | undefined;
    let lastError: unknown;
    for (const pinned of orderAddresses(addresses)) {
      try {
        result = await send(pinned);
        break;
      } catch (err) {
        lastError = err;
        if (err instanceof Error && err.message === "Remote response too large") throw err;
      }
    }
    if (!result) throw lastError instanceof Error ? lastError : new Error("Remote request failed");
    if ([301, 302, 303, 307, 308].includes(result.status) && result.headers.location) {
      if (hop >= (options.maxRedirects ?? 3)) throw new Error("Too many redirects");
      // Never forward signed POST bodies to an untrusted redirect destination.
      if (options.method === "POST") throw new Error("Webhook destination redirected");
      current = new URL(String(result.headers.location), url).href;
      continue;
    }
    return { ...result, finalUrl: current };
  }
  throw new Error("Too many redirects");
}
