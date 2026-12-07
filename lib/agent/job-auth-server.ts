/**
 * Verify a Worker → app request (tool bridge, callback). Server only.
 * Reads the raw body once and returns it parsed when the signature holds.
 */
import { NextRequest, NextResponse } from "next/server";
import { verifyRequest, SIGNATURE_HEADER, TIMESTAMP_HEADER } from "./job-signing";
import { agentsRuntimeSecret } from "./runtime-config";

export const MAX_JOB_REQUEST_BYTES = 1_000_000;

export async function readSignedJobRequest<T>(req: NextRequest): Promise<{ ok: true; body: T } | { ok: false; response: NextResponse }> {
  const secret = agentsRuntimeSecret();
  if (process.env.LONG_RUN_BACKEND?.trim() !== "cloudflare" || !secret) {
    return { ok: false, response: NextResponse.json({ error: "Background jobs are not enabled." }, { status: 503 }) };
  }
  const raw = await req.text();
  if (raw.length > MAX_JOB_REQUEST_BYTES) return { ok: false, response: NextResponse.json({ error: "too large" }, { status: 413 }) };
  const url = new URL(req.url);
  const v = await verifyRequest(secret, {
    audience: "app",
    method: "POST",
    path: url.pathname + url.search,
    body: raw,
    timestamp: req.headers.get(TIMESTAMP_HEADER),
    signature: req.headers.get(SIGNATURE_HEADER),
  });
  if (!v.ok) return { ok: false, response: NextResponse.json({ error: "unauthorized" }, { status: v.reason === "no_secret" ? 503 : 401 }) };
  try {
    return { ok: true, body: JSON.parse(raw) as T };
  } catch {
    return { ok: false, response: NextResponse.json({ error: "body must be JSON" }, { status: 400 }) };
  }
}
