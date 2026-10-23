import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { loadProfileBridge, loadWorth } from "@/lib/spine/server";
import { moduleOrderForSubtypes } from "@/lib/spine/model";

/** /api/spine/worth: worth dashboard data for the signed in artist. */
export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ available: false }, { status: 200 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const sb = createServiceClient();
  const [worth, bridge] = await Promise.all([loadWorth(sb, user.id), loadProfileBridge(sb, user.id)]);
  return NextResponse.json({
    available: true,
    worth,
    artistKind: bridge.artistKind,
    musicSubtypes: bridge.musicSubtypes,
    moduleOrder: moduleOrderForSubtypes(bridge.musicSubtypes),
    completeness: bridge.completeness,
  });
}
