import { NextRequest, NextResponse } from "next/server";
import { isIP } from "node:net";
import { takeToken } from "@/lib/rate-limit";
import {
  EPK_TEMPLATES,
  EpkTemplateType,
  missingRequiredFields,
  normalizeEpkInputs,
} from "@/lib/epk/epk-builder-engine";
import { executeEpkKitPipeline } from "@/lib/epk/epk-kit";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 64 * 1024;

async function readLimitedJson(req: NextRequest): Promise<unknown> {
  const declared = Number(req.headers.get("content-length"));
  if (declared > MAX_BODY_BYTES) throw new Error("body_too_large");
  if (!req.body) throw new Error("invalid_body");
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) throw new Error("body_too_large");
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}


export async function POST(req: NextRequest) {
  // Vercel supplies this forwarding header; refuse unknown addresses instead of
  // falling back to a shared bucket or trusting an arbitrary custom client ID.
  const forwarded = req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim();
  if (!ip || !isIP(ip)) {
    return NextResponse.json({ success: false, error: "Client address unavailable" }, { status: 400 });
  }
  const rate = await takeToken({ key: `epk-build:${ip}`, capacity: 3, refillPerSecond: 3 / 3600 });
  if (!rate.allowed) {
    return NextResponse.json({ success: false, error: "Too many EPK builds" }, {
      status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) },
    });
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await readLimitedJson(req);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid_body");
    body = parsed as Record<string, unknown>;
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error && error.message === "body_too_large"
      ? "Request body too large" : "Invalid JSON body" }, {
      status: error instanceof Error && error.message === "body_too_large" ? 413 : 400,
    });
  }
  try {
    const template: EpkTemplateType = EPK_TEMPLATES.includes(body.template as EpkTemplateType)
      ? (body.template as EpkTemplateType) : "kit";

    // Normalize the untrusted body, then enforce the EPK Agent phase gate:
    // artist name, genre and a real booking email. We never substitute a
    // placeholder email or default genre — that would ship invented facts.
    const inputs = normalizeEpkInputs(body);
    const missing = missingRequiredFields(inputs);
    if (missing.length) {
      return NextResponse.json({ success: false, error: "Missing required EPK fields", missing }, { status: 422 });
    }

    const compiled = await executeEpkKitPipeline(inputs, template);

    return NextResponse.json({
      success: true,
      epk: compiled,
      qa: compiled.qa,
    });
  } catch (error) {
    console.error("[EpkBuild] Error executing EPK pipeline:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate EPK" },
      { status: 500 }
    );
  }
}
