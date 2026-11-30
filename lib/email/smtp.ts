/**
 * Bring-your-own-SMTP: artists on custom-domain webmail (not Gmail) send
 * outreach from their own address and track what went out.
 *
 * Passwords are stored only as AES-256-GCM envelopes (lib/ai/key-crypto.ts,
 * provider "smtp"); plaintext exists in memory for the duration of one
 * verify or send call and is never logged.
 *
 * Every send is recorded in public.smtp_send_log (the tracking surface) with
 * status sent/failed, the provider message id on success, and a short
 * sanitized error on failure. Platform email (Resend) stays transactional.
 */
import "server-only";
import dns from "node:dns/promises";
import net from "node:net";
import tls from "node:tls";
import nodemailer from "nodemailer";
import { encryptKey, decryptKey } from "@/lib/ai/key-crypto";

export const SMTP_PROVIDER = "smtp";

/** Submission ports only, always encrypted: 465 implicit TLS, 587 STARTTLS. */
export const ALLOWED_SMTP_PORTS: readonly number[] = [465, 587];

const BLOCKED_HOST_ERROR =
  "That mail server does not look like a public internet address. Use your provider's public SMTP host (e.g. mail.example.co.uk).";

export interface SmtpAccountInput {
  label: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromAddress: string;
  fromName?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HOST_RE = /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i;

/** Validate and normalize user-supplied SMTP settings. Returns an error string or the clean input. */
export function validateSmtpInput(raw: unknown): SmtpAccountInput | { error: string } {
  if (!raw || typeof raw !== "object") return { error: "Missing settings." };
  const b = raw as Record<string, unknown>;
  const label = typeof b.label === "string" ? b.label.trim().slice(0, 80) : "";
  const host = typeof b.host === "string" ? b.host.trim().toLowerCase() : "";
  const port = typeof b.port === "number" ? b.port : Number(b.port);
  const secure = b.secure !== false;
  const username = typeof b.username === "string" ? b.username.trim() : "";
  const password = typeof b.password === "string" ? b.password : "";
  const fromAddress = typeof b.fromAddress === "string" ? b.fromAddress.trim().toLowerCase() : "";
  const fromName = typeof b.fromName === "string" ? b.fromName.trim().slice(0, 80) : undefined;
  if (!label || label.length > 80) return { error: "Name this mailbox (e.g. \"Press email\")." };
  if (!HOST_RE.test(host) || host.length > 253) return { error: "Enter the SMTP host, e.g. mail.example.co.uk." };
  if (!Number.isInteger(port) || !ALLOWED_SMTP_PORTS.includes(port)) return { error: "Use port 465 (SSL) or 587 (STARTTLS). Other ports are not supported." };
  if (!username || username.length > 320) return { error: "Enter the mailbox username." };
  if (password.length < 1 || password.length > 512) return { error: "Enter the mailbox password." };
  if (!EMAIL_RE.test(fromAddress) || fromAddress.length > 320) return { error: "Enter the from address, e.g. you@example.co.uk." };
  return { label, host, port, secure, username, password, fromAddress, fromName };
}

export function encryptSmtpPassword(userId: string, password: string): string {
  return encryptKey(password, userId, SMTP_PROVIDER);
}
export function decryptSmtpPassword(userId: string, envelope: string): string {
  return decryptKey(envelope, userId, SMTP_PROVIDER);
}

function isPublicIPv4(ip: string): boolean {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = p;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false; // current-net, private, loopback, multicast/reserved/broadcast
  if (a === 100 && b >= 64 && b <= 127) return false; // CGNAT
  if (a === 169 && b === 254) return false; // link-local incl. cloud metadata 169.254.169.254
  if (a === 172 && b >= 16 && b <= 31) return false; // private
  if (a === 192 && b === 168) return false; // private
  if (a === 192 && b === 0) return false; // IETF assignments + TEST-NET-1
  if (a === 198 && (b === 18 || b === 19 || b === 51)) return false; // benchmark + TEST-NET-2
  if (a === 203 && b === 0) return false; // TEST-NET-3
  return true;
}

export function isPublicIp(ip: string): boolean {
  if (net.isIPv4(ip)) return isPublicIPv4(ip);
  if (!net.isIPv6(ip)) return false;
  const s = ip.toLowerCase();
  if (s === "::" || s === "::1") return false; // unspecified, loopback
  if (/^fe[89ab]/.test(s)) return false; // fe80::/10 link-local
  if (s.startsWith("fc") || s.startsWith("fd")) return false; // fc00::/7 unique-local
  if (s.startsWith("ff")) return false; // multicast
  if (s.startsWith("2001:db8")) return false; // documentation range
  if (s.startsWith("64:ff9b::")) return false; // NAT64 well-known prefix: embedded v4 not verifiable here
  const mapped = s.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPublicIPv4(mapped[1]); // IPv4-mapped IPv6
  return true;
}

/**
 * Shared SSRF policy for verify AND send: submission ports only, and the
 * host must resolve to public IPs exclusively (any non-public answer blocks
 * the whole host). The returned addresses are pinned at connect time via
 * getSocket, so a DNS change between this check and connect cannot retarget
 * the connection (no rebinding window).
 */
export async function assertPublicMailHost(host: string, port: number): Promise<{ addresses: string[] } | { error: string }> {
  if (!ALLOWED_SMTP_PORTS.includes(port)) return { error: "Use port 465 (SSL) or 587 (STARTTLS). Other ports are not supported." };
  if (net.isIP(host)) {
    return isPublicIp(host) ? { addresses: [host] } : { error: BLOCKED_HOST_ERROR };
  }
  try {
    const all = await dns.lookup(host, { all: true, verbatim: true });
    const addresses = Array.from(new Set(all.map((a) => a.address)));
    if (addresses.length === 0 || !addresses.every(isPublicIp)) return { error: BLOCKED_HOST_ERROR };
    return { addresses };
  } catch {
    return { error: "Could not resolve that mail server." };
  }
}

/** Connect only to the addresses the policy already verified; TLS identity stays the hostname. */
function pinnedGetSocket(host: string, addresses: string[], port: number) {
  return (options: { secured?: boolean }, callback: (err: Error | null, socket?: net.Socket) => void): void => {
    let i = 0;
    const tryNext = (): void => {
      if (i >= addresses.length) {
        callback(new Error("Could not connect to the mail server."));
        return;
      }
      const ip = addresses[i++];
      const onFail = () => {
        sock.destroy();
        tryNext();
      };
      const onReady = () => {
        sock.removeListener("error", onFail);
        sock.removeListener("timeout", onFail);
        callback(null, sock);
      };
      const sock: net.Socket = options.secured
        ? tls.connect({ host: ip, port, servername: host, rejectUnauthorized: true, timeout: 10_000 }, onReady)
        : net.connect({ host: ip, port, timeout: 10_000 }, onReady);
      sock.once("error", onFail);
      sock.once("timeout", onFail);
    };
    tryNext();
  };
}

function transportFor(
  account: Omit<SmtpAccountInput, "label" | "fromAddress" | "fromName">,
  addresses: string[],
) {
  return nodemailer.createTransport({
    host: account.host,
    port: account.port,
    secure: account.secure,
    requireTLS: !account.secure, // 587: refuse servers without STARTTLS - never send credentials in plaintext
    auth: { user: account.username, pass: account.password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    // Artist webmail often chains through a CDN cert; fail closed by default.
    tls: { rejectUnauthorized: true, servername: account.host },
    getSocket: pinnedGetSocket(account.host, addresses, account.port) as never,
  });
}

/** Prove the login works before storing it. Returns null on success or a short reason. */
export async function verifySmtpAccount(account: SmtpAccountInput): Promise<string | null> {
  const gate = await assertPublicMailHost(account.host, account.port);
  if ("error" in gate) return gate.error;
  try {
    const t = transportFor(account, gate.addresses);
    await t.verify();
    t.close();
    return null;
  } catch (err) {
    return sanitizeSmtpError(err);
  }
}

export interface SmtpSendResult {
  ok: boolean;
  messageId?: string;
  error?: string;
}

export async function sendSmtpEmail(
  account: SmtpAccountInput,
  msg: { to: string; subject: string; text?: string; html?: string },
): Promise<SmtpSendResult> {
  const gate = await assertPublicMailHost(account.host, account.port);
  if ("error" in gate) return { ok: false, error: gate.error };
  try {
    const t = transportFor(account, gate.addresses);
    const from = account.fromName ? { name: account.fromName, address: account.fromAddress } : account.fromAddress;
    const info = await t.sendMail({ from, to: msg.to, subject: msg.subject, text: msg.text, html: msg.html });
    t.close();
    return { ok: true, messageId: typeof info.messageId === "string" ? info.messageId : undefined };
  } catch (err) {
    return { ok: false, error: sanitizeSmtpError(err) };
  }
}

/** SMTP errors can echo credentials or host internals; keep the log line short and safe. */
export function sanitizeSmtpError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  const code = (err as { code?: unknown } | null)?.code;
  const head = typeof code === "string" && code ? `${code}: ` : "";
  return `${head}${msg}`.replace(/[a-z0-9._%+-]+@[a-z0-9.-]+/gi, "[address]").slice(0, 200);
}

/** Validate a single outreach message before it reaches the transport. */
export function validateSendInput(raw: unknown): { to: string; subject: string; text?: string; html?: string } | { error: string } {
  if (!raw || typeof raw !== "object") return { error: "Missing message." };
  const b = raw as Record<string, unknown>;
  const to = typeof b.to === "string" ? b.to.trim().toLowerCase() : "";
  const subject = typeof b.subject === "string" ? b.subject.trim() : "";
  const text = typeof b.text === "string" ? b.text : undefined;
  const html = typeof b.html === "string" ? b.html : undefined;
  if (!EMAIL_RE.test(to) || to.length > 320) return { error: "Enter one recipient address." };
  if (!subject || subject.length > 200 || /[\r\n]/.test(subject)) return { error: "Enter a one-line subject (max 200 chars)." };
  if (!text && !html) return { error: "Write the email body." };
  if ((text?.length ?? 0) > 50_000 || (html?.length ?? 0) > 100_000) return { error: "Email body is too long." };
  return { to, subject, text, html };
}
