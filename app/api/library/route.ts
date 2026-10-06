import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { listLibrary } from "@/lib/library/server";

export const runtime = "nodejs";

/** GET /api/library — the signed-in artist's saved outputs, newest first. */
export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Storage not configured" }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const items = await listLibrary(createServiceClient(), user.id);
  return NextResponse.json({ items });
}
