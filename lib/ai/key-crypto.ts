import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/** Envelope key is never stored with ciphertext. AAD prevents cross-user substitution. */
function masterKey(): Buffer {
  const value = process.env.BYOK_ENCRYPTION_KEY ?? "";
  if (!/^[a-f0-9]{64}$/i.test(value)) throw new Error("byok_encryption_not_configured");
  return Buffer.from(value, "hex");
}
export function encryptKey(key: string, userId: string, provider: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", masterKey(), iv);
  cipher.setAAD(Buffer.from(`artispreneur:byok:v1:${userId}:${provider}`));
  const encrypted = Buffer.concat([cipher.update(key, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), encrypted.toString("base64")].join(".");
}
export function decryptKey(envelope: string, userId: string, provider: string): string {
  const [version, iv, tag, body, extra] = envelope.split(".");
  if (version !== "v1" || !iv || !tag || !body || extra) throw new Error("invalid_key_envelope");
  const decipher = createDecipheriv("aes-256-gcm", masterKey(), Buffer.from(iv, "base64"));
  decipher.setAAD(Buffer.from(`artispreneur:byok:v1:${userId}:${provider}`));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(body, "base64")), decipher.final()]).toString("utf8");
}
