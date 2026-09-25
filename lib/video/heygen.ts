/**
 * HeyGen cloud rendering for HyperFrames projects (server-only).
 *
 * Mirrors what `npx hyperframes cloud render` does (hyperframes CLI 0.8.75,
 * src/cloud): direct-to-S3 upload of the project zip, then
 * POST /v3/hyperframes/renders, then poll GET /v3/hyperframes/renders/{id}
 * until status is "completed" (signed video_url) or "failed".
 *
 * Auth: HEYGEN_API_KEY (or HYPERFRAMES_API_KEY) in the x-api-key header —
 * the same credential resolution order the CLI uses.
 */
import "server-only";
import { createHash } from "node:crypto";

const BASE = (process.env.HEYGEN_API_URL || "https://api.heygen.com").replace(/\/+$/, "");
const TIMEOUT_MS = 25_000;

function apiKey(): string | null {
  return process.env.HEYGEN_API_KEY || process.env.HYPERFRAMES_API_KEY || null;
}

export function isHeygenConfigured(): boolean {
  return Boolean(apiKey());
}

export class HeygenError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init: { method: string; body?: unknown; idempotencyKey?: string }): Promise<T> {
  const key = apiKey();
  if (!key) throw new HeygenError("HEYGEN_API_KEY is not configured", 503);
  const headers: Record<string, string> = { "x-api-key": key };
  if (init.body !== undefined) headers["content-type"] = "application/json";
  if (init.idempotencyKey) headers["Idempotency-Key"] = init.idempotencyKey;
  const res = await fetch(`${BASE}${path}`, {
    method: init.method,
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON error body */
  }
  if (!res.ok) {
    const err = (parsed as { error?: { message?: string } } | null)?.error;
    throw new HeygenError(err?.message || `HeyGen API ${res.status}`, res.status);
  }
  // HeyGen wraps payloads in { data: ... }.
  if (parsed && typeof parsed === "object" && "data" in parsed) return (parsed as { data: T }).data;
  return parsed as T;
}

function normalizeHeaders(raw: Record<string, unknown> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw ?? {})) {
    if (typeof v === "string") out[k] = v;
    else if (typeof v === "number" || typeof v === "boolean") out[k] = String(v);
  }
  return out;
}

async function uploadZip(bytes: Uint8Array, filename: string, idempotencyKey: string): Promise<string> {
  const checksum_sha256 = createHash("sha256").update(bytes).digest("hex");
  const init = await call<{ asset_id: string; upload_url: string; upload_headers?: Record<string, unknown> }>(
    "/v3/assets/direct-uploads",
    {
      method: "POST",
      body: { filename, content_type: "application/zip", size_bytes: bytes.byteLength, checksum_sha256 },
      idempotencyKey,
    },
  );
  const put = await fetch(init.upload_url, {
    method: "PUT",
    headers: { "content-type": "application/zip", ...normalizeHeaders(init.upload_headers) },
    body: new Blob([bytes as BlobPart], { type: "application/zip" }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!put.ok) throw new HeygenError(`Upload failed (${put.status})`, 502);

  // Completion can briefly 409 while S3 settles; the CLI retries the same way.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const done = await call<{ asset_id: string }>(`/v3/assets/${encodeURIComponent(init.asset_id)}/complete`, {
        method: "POST",
        body: { checksum_sha256 },
      });
      return done.asset_id;
    } catch (e) {
      if (!(e instanceof HeygenError) || e.status !== 409 || attempt === 4) throw e;
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  throw new HeygenError("Upload never finalized", 502);
}

export interface CloudRender {
  render_id: string;
  status: string;
  video_url?: string | null;
  thumbnail_url?: string | null;
  error?: string | null;
}

export async function submitCloudRender(args: {
  zip: Uint8Array;
  filename: string;
  aspectRatio: "16:9" | "9:16" | "1:1";
  title: string;
  idempotencyKey: string;
}): Promise<CloudRender> {
  const assetId = await uploadZip(args.zip, args.filename, args.idempotencyKey);
  const created = await call<{ render_id: string; status?: string }>("/v3/hyperframes/renders", {
    method: "POST",
    body: {
      project: { type: "asset_id", asset_id: assetId },
      aspect_ratio: args.aspectRatio,
      quality: "standard",
      format: "mp4",
      title: args.title.slice(0, 120),
    },
    idempotencyKey: args.idempotencyKey,
  });
  return { render_id: created.render_id, status: created.status ?? "queued" };
}

export async function getCloudRender(renderId: string): Promise<CloudRender> {
  const d = await call<CloudRender & { error?: unknown; failure_reason?: unknown }>(
    `/v3/hyperframes/renders/${encodeURIComponent(renderId)}`,
    { method: "GET" },
  );
  const err = typeof d.error === "string" ? d.error : typeof d.failure_reason === "string" ? d.failure_reason : null;
  return {
    render_id: d.render_id ?? renderId,
    status: d.status,
    video_url: d.video_url ?? null,
    thumbnail_url: d.thumbnail_url ?? null,
    error: err,
  };
}
