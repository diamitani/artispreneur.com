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
import nodemailer from "nodemailer";
import { encryptKey, decryptKey } from "@/lib/ai/key-crypto";

export const SMTP_PROVIDER = "smtp";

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
  if (!Number.isInteger(port) || port < 1 || port > 65535) return { error: "Enter a valid SMTP port (usually 465 or 587)." };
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

function transportFor(account: Omit<SmtpAccountInput, "label" | "fromAddress" | "fromName">) {
  return nodemailer.createTransport({
    host: account.host,
    port: account.port,
    secure: account.secure,
    auth: { user: account.username, pass: account.password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    // Artist webmail often chains through a CDN cert; fail closed by default.
    tls: { rejectUnauthorized: true },
  });
}

/** Prove the login works before storing it. Returns null on success or a short reason. */
export async function verifySmtpAccount(account: SmtpAccountInput): Promise<string | null> {
  try {
    const t = transportFor(account);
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
  try {
    const t = transportFor(account);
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
