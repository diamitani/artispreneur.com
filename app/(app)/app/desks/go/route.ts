import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, isSupabaseConfigured, createServiceClient } from "@/lib/supabase/server";
import { getSkill } from "@/lib/skills/catalog";
import { markToolUsed } from "@/lib/skills/installations-server";
import { DESK_KINDS, type DeskKind } from "@/lib/desks/config";

/**
 * GET /app/desks/go?skill=<slug> — run a skill in the ONE chat: the skill is
 * attached as a chip and its starter prompt is pre-filled, ready to send.
 * GET /app/desks/go?kind=<desk kind> — open the one chat as that specialist
 * (e.g. kind=outreach), for links that don't start a skill.
 *
 * These used to land on the legacy per-desk console; everything now opens in
 * the single chat at /app so there's one place to talk to the team.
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
  if (!skill && !kind) return NextResponse.redirect(new URL(slug ? "/services" : "/app", req.url));

  if (skill) {
    if (isSupabaseConfigured()) {
      try {
        const sb = createServiceClient();
        await markToolUsed(sb, user.id, skill.slug);
      } catch {
        // Usage tracking is best-effort; never block the run on it.
      }
    }
    const target = new URL("/app", req.url);
    target.searchParams.set("skill", skill.slug);
    target.searchParams.set("seed", skill.starter);
    return NextResponse.redirect(target);
  }

  const target = new URL("/app", req.url);
  target.searchParams.set("specialist", kind!);
  return NextResponse.redirect(target);
}
