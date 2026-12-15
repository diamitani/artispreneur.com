import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { takeToken } from "@/lib/rate-limit";
import { generateEpkDeck } from "@/lib/epk/presenton";
import { getKitType } from "@/lib/epk/kit-types";

export const runtime = "nodejs";
export const maxDuration = 150;

/**
 * Owner-checked slide deck for a saved EPK (POST, body {kit, format}).
 * Built only from the saved kit's facts. Without a Presenton instance
 * configured it returns the facts-only outline with status not_configured.
 * The deck is private review material: nothing is sent or published.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = await req.json().catch(() => ({})) as { kit?: string; format?: string };
  const kit = body.kit || "general";
  if (!getKitType(kit)) return NextResponse.json({ error: "Unknown press kit type" }, { status: 400 });
  const format = body.format === "pdf" ? "pdf" : "pptx";
  const sb = createServiceClient();
  const { data, error } = await sb.from("epk_packages").select("package").eq("user_id", user.id).eq("id", params.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load EPK" }, { status: 503 });
  if (!data?.package?.inputs) return NextResponse.json({ error: "EPK not found" }, { status: 404 });
  const rate = await takeToken({ key: `epk-deck:${user.id}`, capacity: 4, refillPerSecond: 1 / 60 });
  if (!rate.allowed) return NextResponse.json({ error: "Please wait before generating another deck." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  const result = await generateEpkDeck(data.package.inputs, kit, { exportAs: format });
  const status = result.status === "failed" ? 502 : result.status === "needs_input" ? 422 : 200;
  return NextResponse.json(result, { status, headers: { "Cache-Control": "private, no-store" } });
}
