/**
 * HMAC request signing shared by the Next app and the Cloudflare agent
 * runtime (cloudflare/src/jobs). Web Crypto only, so the same file runs on
 * Node 20+ (Vercel) and on Workers.
 *
 * Signed string: `${audience}\n${timestamp}\n${METHOD}\n${path}\n${sha256(body)}`
 *   audience  "worker" for app → Worker calls, "app" for Worker → app calls,
 *             so a signature for one direction can't be replayed in the other.
 *   timestamp unix seconds; requests older/newer than MAX_SKEW_SECONDS fail.
 *   path      pathname + search, e.g. "/jobs/job_123?user=abc".
 * Headers: X-AP-Timestamp, X-AP-Signature (hex HMAC-SHA256).
 */

export type SignatureAudience = "worker" | "app";

export const SIGNATURE_HEADER = "x-ap-signature";
export const TIMESTAMP_HEADER = "x-ap-timestamp";
export const MAX_SKEW_SECONDS = 300;
/** A shared secret shorter than this is refused on both sides. */
export const MIN_SECRET_LENGTH = 32;

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(body: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(body)));
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

export async function canonicalString(args: {
  audience: SignatureAudience; timestamp: number; method: string; path: string; body: string;
}): Promise<string> {
  return [args.audience, String(args.timestamp), args.method.toUpperCase(), args.path, await sha256Hex(args.body)].join("\n");
}

export async function signRequest(secret: string, args: {
  audience: SignatureAudience; method: string; path: string; body?: string; now?: number;
}): Promise<Record<string, string>> {
  if (!secret || secret.length < MIN_SECRET_LENGTH) throw new Error(`shared secret must be at least ${MIN_SECRET_LENGTH} characters`);
  const timestamp = Math.floor((args.now ?? Date.now()) / 1000);
  const sig = await hmacHex(secret, await canonicalString({ ...args, body: args.body ?? "", timestamp }));
  return { [TIMESTAMP_HEADER]: String(timestamp), [SIGNATURE_HEADER]: sig };
}

/** Constant-time over equal-length hex strings. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export type VerifyResult = { ok: true } | { ok: false; reason: "no_secret" | "missing" | "stale" | "bad_signature" };

export async function verifyRequest(secret: string | undefined, args: {
  audience: SignatureAudience; method: string; path: string; body: string;
  timestamp: string | null; signature: string | null; now?: number;
}): Promise<VerifyResult> {
  if (!secret || secret.length < MIN_SECRET_LENGTH) return { ok: false, reason: "no_secret" };
  if (!args.timestamp || !args.signature) return { ok: false, reason: "missing" };
  const ts = Number(args.timestamp);
  const nowS = Math.floor((args.now ?? Date.now()) / 1000);
  if (!Number.isFinite(ts) || Math.abs(nowS - ts) > MAX_SKEW_SECONDS) return { ok: false, reason: "stale" };
  const expected = await hmacHex(secret, await canonicalString({ ...args, timestamp: ts }));
  return safeEqual(expected, args.signature.toLowerCase()) ? { ok: true } : { ok: false, reason: "bad_signature" };
}

/** Path + query of a URL, the form that gets signed. */
export function signedPath(url: string | URL): string {
  const u = typeof url === "string" ? new URL(url) : url;
  return `${u.pathname}${u.search}`;
}
