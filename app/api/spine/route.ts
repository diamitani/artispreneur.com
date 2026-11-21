import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { hasTierAtLeast } from "@/lib/entitlements";
import { loadProfileBridge, loadSpineWorks } from "@/lib/spine/server";

/**
 * /api/spine: spine read model plus work writes.
 * Session auth required. Paid spine writes require All-Access or Label
 * (entitlement fail closed). Every write carries writer attribution.
 */
export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ works: [], available: false }, { status: 200 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const sb = createServiceClient();
  const scopeError=await catalogScopeError(sb,user.id);
  if(scopeError)return NextResponse.json(scopeError,{status:scopeError.status});
  const [works, bridge] = await Promise.all([loadSpineWorks(sb, user.id), loadProfileBridge(sb, user.id)]);
  return NextResponse.json({ works, completeness: bridge.completeness, artistKind: bridge.artistKind, musicSubtypes: bridge.musicSubtypes, available: true });
}

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Spine storage is not configured yet." }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const sb = createServiceClient();
  const scopeError=await catalogScopeError(sb,user.id);
  if(scopeError)return NextResponse.json(scopeError,{status:scopeError.status});
  if (!(await hasTierAtLeast(sb, user.id, "all_access"))) {
    return NextResponse.json({ error: "All-Access is required for spine writes." }, { status: 403 });
  }
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 200) : "";
  if (!title) return NextResponse.json({ error: "A work title is required." }, { status: 400 });
  const runId = typeof body.runId === "string" ? body.runId.slice(0, 80) : "manual";
  try {
    const { data, error } = await sb
      .from("catalog_tracks")
      .insert({
        user_id: user.id,
        title,
        isrc: typeof body.isrc === "string" ? body.isrc.slice(0, 20) : null,
        status: "draft",
        metadata: { iswc: typeof body.iswc === "string" ? body.iswc.slice(0, 20) : null, spine_writer_run_id: runId },
      })
      .select("id")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 502 });
    return NextResponse.json({ id: (data as { id: string }).id, writerRunId: runId });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Spine write failed." }, { status: 502 });
  }
}
