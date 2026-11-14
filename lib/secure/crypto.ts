/**
 * App-layer envelope encryption for sensitive identifiers (SSN/TIN).
 *
 * AES-256-GCM with a key that lives only in the server environment
 * (SENSITIVE_DATA_KEY, 64 hex chars) and is separate from BYOK_ENCRYPTION_KEY.
 * The ciphertext is then stored in Supabase Vault, which encrypts it again
 * with the project's root key (kept outside the database). A database dump
 * alone, or the app key alone, reveals nothing.
 *
 * AAD binds each envelope to (user, token, kind) so a ciphertext can't be
 * moved to another user's token.
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function key(): Buffer {
  const value = process.env.SENSITIVE_DATA_KEY ?? "";
  if (!/^[a-f0-9]{64}$/i.test(value)) throw new Error("sensitive_data_key_not_configured");
  return Buffer.from(value, "hex");
}

export function sensitiveEncryptionConfigured(): boolean {
  return /^[a-f0-9]{64}$/i.test(process.env.SENSITIVE_DATA_KEY ?? "");
}

function aad(userId: string, token: string, kind: string): Buffer {
  return Buffer.from(`artispreneur:sensitive:v1:${userId}:${token}:${kind}`);
}

export function sealSecret(plaintext: string, ctx: { userId: string; token: string; kind: string }): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(aad(ctx.userId, ctx.token, ctx.kind));
  const body = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), body.toString("base64")].join(".");
}

export function openSecret(envelope: string, ctx: { userId: string; token: string; kind: string }): string {
  const [version, iv, tag, body, extra] = envelope.split(".");
  if (version !== "v1" || !iv || !tag || !body || extra) throw new Error("invalid_sensitive_envelope");
  const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  decipher.setAAD(aad(ctx.userId, ctx.token, ctx.kind));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(body, "base64")), decipher.final()]).toString("utf8");
}

/** Opaque, unguessable reference handed to plans, runs and the UI. Not a secret. */
export function newSensitiveToken(): string {
  return `tok_${randomBytes(16).toString("hex")}`;
}
