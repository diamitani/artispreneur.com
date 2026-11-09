/** Shared by artispreneur.com (signs tokens) and apps/data-api (verifies them). Pure: WebCrypto only. */
/**
 * Studio sign-in tokens.
 *
 * artispreneur.com checks the person is signed in and on a paid plan, then
 * signs a short-lived token with STUDIO_SESSION_SECRET (shared with this
 * Worker). The Studio app sends it with every connection. No token, an
 * expired token, a bad signature, or a free plan → refused (fail closed).
 *
 * Format: "v1.<base64url JSON claims>.<base64url HMAC-SHA256>"
 */
export const STUDIO_TIERS = ["all_access", "pro", "label"] as const;
export type StudioTier = (typeof STUDIO_TIERS)[number];

export interface StudioClaims {
  /** The artist's user id (Supabase auth uuid). */
  sub: string;
  tier: StudioTier;
  /** Unix seconds. */
  exp: number;
  /** Display name for the UI only. Never used for access decisions. */
  name?: string;
}

export const MAX_TOKEN_SECONDS = 12 * 3600;
const SUB = /^[A-Za-z0-9_-]{8,64}$/;

const enc = new TextEncoder();
const b64url = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function hmac(secret: string, data: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

export async function signStudioToken(claims: StudioClaims, secret: string): Promise<string> {
  if (!secret || secret.length < 32) throw new Error("STUDIO_SESSION_SECRET must be at least 32 characters");
  const body = b64url(enc.encode(JSON.stringify(claims)));
  return `v1.${body}.${b64url(await hmac(secret, `v1.${body}`))}`;
}

export type VerifyResult = { ok: true; claims: StudioClaims } | { ok: false; reason: string };

export async function verifyStudioToken(token: string | null | undefined, secret: string | undefined, nowSeconds = Math.floor(Date.now() / 1000)): Promise<VerifyResult> {
  if (!secret || secret.length < 32) return { ok: false, reason: "studio_not_configured" };
  if (!token) return { ok: false, reason: "missing_token" };
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return { ok: false, reason: "malformed_token" };
  let sig: Uint8Array;
  try {
    sig = fromB64url(parts[2]);
  } catch {
    return { ok: false, reason: "malformed_token" };
  }
  const expected = await hmac(secret, `v1.${parts[1]}`);
  let diff = sig.length ^ expected.length;
  for (let i = 0; i < expected.length; i++) diff |= (sig[i] ?? 0) ^ expected[i];
  if (diff !== 0) return { ok: false, reason: "bad_signature" };
  let claims: StudioClaims;
  try {
    claims = JSON.parse(new TextDecoder().decode(fromB64url(parts[1])));
  } catch {
    return { ok: false, reason: "malformed_token" };
  }
  if (typeof claims.sub !== "string" || !SUB.test(claims.sub)) return { ok: false, reason: "bad_subject" };
  if (!STUDIO_TIERS.includes(claims.tier)) return { ok: false, reason: "plan_not_eligible" };
  if (typeof claims.exp !== "number" || claims.exp <= nowSeconds) return { ok: false, reason: "expired" };
  if (claims.exp - nowSeconds > MAX_TOKEN_SECONDS) return { ok: false, reason: "lifetime_too_long" };
  return { ok: true, claims };
}

/** Each artist gets their own copy of each agent: "<user>.<agent-slug>". */
export function agentInstanceName(sub: string, slug: string): string {
  return `${sub}.${slug}`;
}

export function parseInstanceName(name: string): { sub: string; slug: string } | null {
  const i = name.indexOf(".");
  if (i <= 0) return null;
  const sub = name.slice(0, i);
  const slug = name.slice(i + 1);
  return SUB.test(sub) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? { sub, slug } : null;
}
