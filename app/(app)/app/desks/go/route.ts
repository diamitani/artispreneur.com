import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { ensureDefaultDesks } from "@/lib/desks/server";
import { getSkill } from "@/lib/skills/catalog";
import { markToolUsed } from "@/lib/skills/installations-server";
import { DESK_KINDS, type DeskKind } from "@/lib/desks/config";

/**
 * GET /app/desks/go?skill=<slug> — open the desk (sub-agent) that runs a
 * skill, with the skill's starter prompt queued in its chat.
 * GET /app/desks/go?kind=<desk kind> — open the artist's built-in team of
 * that kind (e.g. kind=outreach), for links that don't start a skill.
 */
export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("skill") ?? "";
  const kindParam = req.nextUrl.searchParams.get("kind") ?? "";
  const skill = getSkill(slug);
  const kind = (DESK_KINDS as readonly string[]).includes(kindParam) ? (kindParam as DeskKind) : null;
  const user = await getRequestUser();
  if (!user) {
    const query = skill ? `?skill=${skill.slug}` : kind ? `?kind=${kind}` : "";
    const next = `/app/desks/go${query}`;
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, req.url));
  }
  // Every catalog skill opens its desk (flagship is only a featured list).
  if (!skill && !kind) return NextResponse.redirect(new URL(slug ? "/services" : "/app/desks", req.url));
  if (!isSupabaseConfigured()) return NextResponse.redirect(new URL("/app/desks", req.url));

  const sb = createServiceClient();
  await ensureDefaultDesks(sb, user.id);
  const { data } = await sb
    .from("desks")
    .select("id")
    .eq("user_id", user.id)
    .eq("kind", skill ? skill.desk : kind!)
    .maybeSingle();
  if (!data) return NextResponse.redirect(new URL("/app/desks", req.url));
  if (skill) await markToolUsed(sb, user.id, skill.slug);
  const target = skill ? `/app/desks/${data.id}?skill=${skill.slug}` : `/app/desks/${data.id}`;
  return NextResponse.redirect(new URL(target, req.url));
}
