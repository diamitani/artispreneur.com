import { createHash } from "node:crypto";

/** Hash every byte of the stored object, retaining only a bounded header. */
export async function readObjectDigest(url: string, maxBytes: number, headBytes: number, timeoutMs = 40000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok || !res.body || res.status === 206) throw new Error("Could not read the complete stored audio object.");
    const declared = res.headers.get("content-length");
    if (declared && Number(declared) > maxBytes) throw new Error("Stored audio exceeds the upload limit.");
    const hash = createHash("sha256"), head: Buffer[] = [];
    let size = 0, kept = 0;
    const reader = res.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > maxBytes) throw new Error("Stored audio exceeds the upload limit.");
        hash.update(value);
        if (kept < headBytes) { const part = Buffer.from(value).subarray(0, headBytes - kept); head.push(part); kept += part.length; }
      }
    } finally { reader.releaseLock(); }
    if (!size || (declared && size !== Number(declared))) throw new Error("Stored audio is empty or incomplete.");
    return { head: Buffer.concat(head), size, sha256: hash.digest("hex") };
  } finally { controller.abort(); clearTimeout(timer); }
}

export function digestTrackId(userId: string, sha256: string) {
  const h = createHash("sha256").update(JSON.stringify(["audio-bytes-v1", userId, sha256])).digest("hex");
  return `${h.slice(0,8)}-${h.slice(8,12)}-5${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;
}
