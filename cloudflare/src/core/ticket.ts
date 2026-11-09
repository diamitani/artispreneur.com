/**
 * Run tickets: how the Next.js app proves "entitlement was checked".
 *
 * The app (which owns purchase / subscription / preview checks) mints a
 * short-lived HMAC-signed ticket per request. The Worker refuses anything
 * without a valid, unexpired, unused ticket for exactly this agent, artist
 * and scope. No ticket, bad signature, expired, wrong scope, replay: refuse.
 * That is the "entitlements fail closed" rule from AGENTS.md, enforced at
 * the edge instead of trusted.
 *
 * Format: v1.<base64url(JSON payload)>.<base64url(HMAC-SHA256 over "v1.<payload>")>
 * Uses WebCrypto only, so it runs in Workers, Node 22 and the Next.js server.
 */
export type TicketScope = "run" | "approve" | "read";

export interface TicketPayload {
  /** Agent slug the ticket is valid for. */
  agent: string;
  artistId: string;
  scope: TicketScope;
  /** Skill id for scope=run; run id for approve/read. */
  subject: string;
  /** Expiry, unix seconds. */
  exp: number;
  /** One-time nonce. */
  nonce: string;
}

export const MAX_TICKET_TTL_SECONDS = 300;

const enc = new TextEncoder();
const dec = new TextDecoder();

function b64urlEncode(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecode(text: string): Uint8Array {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmacKey(secret: string, usage: "sign" | "verify"): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [usage]);
}

export async function signTicket(secret: string, payload: TicketPayload): Promise<string> {
  if (!secret) throw new Error("ticket secret is required");
  const body = `v1.${b64urlEncode(enc.encode(JSON.stringify(payload)))}`;
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(secret, "sign"), enc.encode(body));
  return `${body}.${b64urlEncode(new Uint8Array(sig))}`;
}

export type TicketCheck =
  | { ok: true; payload: TicketPayload }
  | { ok: false; reason: "missing" | "malformed" | "bad_signature" | "expired" | "wrong_agent" | "wrong_scope" | "wrong_subject" | "ttl_too_long" };

export interface TicketExpectation {
  agent: string;
  scope: TicketScope;
  /** Expected subject (skill id or run id). */
  subject: string;
  nowSeconds: number;
}

export async function verifyTicket(secret: string, ticket: string | null, want: TicketExpectation): Promise<TicketCheck> {
  if (!secret) return { ok: false, reason: "bad_signature" }; // unconfigured secret fails closed
  if (!ticket) return { ok: false, reason: "missing" };
  const parts = ticket.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return { ok: false, reason: "malformed" };
  let payload: TicketPayload;
  try {
    const valid = await crypto.subtle.verify(
      "HMAC", await hmacKey(secret, "verify"), b64urlDecode(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`),
    );
    if (!valid) return { ok: false, reason: "bad_signature" };
    payload = JSON.parse(dec.decode(b64urlDecode(parts[1]))) as TicketPayload;
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (typeof payload.agent !== "string" || typeof payload.artistId !== "string" || !payload.artistId ||
      typeof payload.subject !== "string" || typeof payload.nonce !== "string" || !payload.nonce ||
      typeof payload.exp !== "number") return { ok: false, reason: "malformed" };
  if (payload.exp <= want.nowSeconds) return { ok: false, reason: "expired" };
  if (payload.exp - want.nowSeconds > MAX_TICKET_TTL_SECONDS) return { ok: false, reason: "ttl_too_long" };
  if (payload.agent !== want.agent) return { ok: false, reason: "wrong_agent" };
  if (payload.scope !== want.scope) return { ok: false, reason: "wrong_scope" };
  if (payload.subject !== want.subject) return { ok: false, reason: "wrong_subject" };
  return { ok: true, payload };
}

/** Stable, non-reversible id for logs. Raw artist ids never reach telemetry. */
export async function hashArtistId(artistId: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(`artist:${artistId}`));
  return Array.from(new Uint8Array(digest).slice(0, 8)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
