import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import type { EpkCompiledPackage } from "@/lib/epk/epk-builder-engine";

export const runtime = "nodejs";
const MAX_PACKAGE_BYTES = 500_000;

function validPackage(value: unknown): value is EpkCompiledPackage {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const p = value as Record<string, unknown>;
  const inputs = p.inputs as Record<string, unknown> | undefined;
  return typeof p.id === "string" && p.id.length > 0 && p.id.length <= 120 &&
    typeof p.templateType === "string" &&
    inputs !== null && typeof inputs === "object" &&
    typeof inputs.artistName === "string" && inputs.artistName.trim().length > 0 &&
    typeof p.htmlOutput === "string" && typeof p.createdAt === "string";
}

async function auth() {
  if (!isSupabaseConfigured()) return { error: NextResponse.json({ error: "Storage not configured" }, { status: 503 }) };
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required" }, { status: 401 }) };
  return { user };
}

export async function GET() {
  const a = await auth();
  if ("error" in a) return a.error;
  const { data, error } = await createServiceClient().from("epk_packages")
    .select("package").eq("user_id", a.user.id).order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "Could not load EPKs; apply migration 014." }, { status: 503 });
  return NextResponse.json({ userId: a.user.id, packages: (data ?? []).map((row) => row.package) });
}

export async function POST(req: NextRequest) {
  const a = await auth();
  if ("error" in a) return a.error;
  const raw = await req.text();
  if (raw.length > MAX_PACKAGE_BYTES) return NextResponse.json({ error: "EPK exceeds storage limit" }, { status: 413 });
  let pkg: unknown;
  try { pkg = JSON.parse(raw).package; } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!validPackage(pkg)) return NextResponse.json({ error: "Invalid EPK" }, { status: 422 });
  const sb = createServiceClient();
  const { error } = await sb.from("epk_packages").upsert(
    { user_id: a.user.id, id: pkg.id, package: pkg, updated_at: new Date().toISOString() },
    { onConflict: "user_id,id" },
  );
  if (error) return NextResponse.json({ error: "Could not save EPK; apply migration 014." }, { status: 503 });
  return NextResponse.json({ ok: true, id: pkg.id });
}
