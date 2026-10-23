import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { hasTierAtLeast } from "@/lib/entitlements";
import { loadRoster } from "@/lib/spine/server";

/** /api/spine/roster: Label roster rollup. Label tier, fail closed. */
export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ available: false, rollup: null }, { status: 200 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const sb = createServiceClient();
  if (!(await hasTierAtLeast(sb, user.id, "label"))) {
    return NextResponse.json({ error: "The roster workspace is part of the Label plan." }, { status: 403 });
  }
  const roster = await loadRoster(sb, user.id);
  return NextResponse.json(roster);
}
