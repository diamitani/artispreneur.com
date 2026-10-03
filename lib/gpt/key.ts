import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Personal connection key for a ChatGPT Custom GPT (or any tool that can call
 * an API). Stateless: the key is signed with a secret the server already has,
 * so no new table or environment variable is needed.
 *
 * Format:  apk_<epoch>.<userId>.<signature>
 * Revoking = changing the epoch stored on the user, which kills every older key.
 */

const PREFIX = "apk_";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EPOCH_RE = /^[0-9a-f]{16}$/;

function sign(secret: string, userId: string, epoch: string): string {
  const key = createHmac("sha256", secret).update("artispreneur-gpt-key-v1").digest();
  return createHmac("sha256", key).update(`${userId}.${epoch}`).digest("base64url");
}

export function newEpoch(): string {
  return randomBytes(8).toString("hex");
}

export function makeKey(secret: string, userId: string, epoch: string): string {
  return `${PREFIX}${epoch}.${userId}.${sign(secret, userId, epoch)}`;
}

export interface ParsedKey { userId: string; epoch: string }

/** Returns the claimed user and epoch only if the signature is genuine. */
export function parseKey(secret: string, raw: string | null | undefined): ParsedKey | null {
  if (!raw || !raw.startsWith(PREFIX) || raw.length > 200) return null;
  const parts = raw.slice(PREFIX.length).split(".");
  if (parts.length !== 3) return null;
  const [epoch, userId, sig] = parts;
  if (!EPOCH_RE.test(epoch) || !UUID_RE.test(userId)) return null;
  const expected = Buffer.from(sign(secret, userId, epoch));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return { userId, epoch };
}

/** Pull a key out of an `Authorization: Bearer …` header value. */
export function bearerFrom(header: string | null | undefined): string | null {
  const m = /^Bearer\s+(\S+)$/i.exec(header ?? "");
  return m ? m[1] : null;
}
