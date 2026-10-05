/**
 * Reads the first bytes of a (signed-URL) object and reports its full size
 * without ever downloading the whole file or hanging on an open stream.
 */

export async function readObjectHead(
  url: string,
  maxBytes: number,
  timeoutMs = 20000
): Promise<{ head: Buffer; size: number } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { Range: `bytes=0-${maxBytes - 1}` },
      signal: controller.signal,
    });
    if (!res.ok || !res.body) return null;

    const range = res.headers.get("content-range"); // "bytes 0-2097151/12345678"
    const total = range ? Number(range.split("/")[1]) : Number(res.headers.get("content-length"));
    if (!Number.isFinite(total) || total <= 0) return null;

    // Normal case: the server honored Range, so the body is already limited to maxBytes.
    // Read it in full; there is no stream left open to cancel.
    if (res.status === 206) {
      const body = Buffer.from(await res.arrayBuffer());
      return { head: body.subarray(0, maxBytes), size: total };
    }

    // Server ignored Range and is streaming the whole file: take maxBytes, then abort
    // the request instead of awaiting a stream cancel (which can hang on open connections).
    const reader = res.body.getReader();
    const chunks: Buffer[] = [];
    let received = 0;
    try {
      while (received < maxBytes) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        chunks.push(Buffer.from(value));
        received += value.length;
      }
    } finally {
      controller.abort();
      reader.cancel().catch(() => undefined); // fire and forget: never block on it
    }

    return { head: Buffer.concat(chunks).subarray(0, maxBytes), size: total };
  } finally {
    clearTimeout(timer);
  }
}
