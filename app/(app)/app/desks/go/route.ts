import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { ensureDefaultDesks } from "@/lib/desks/server";
import { getSkill } from "@/lib/skills/catalog";
import { isFlagshipSkill } from "@/lib/skills/flagship";

/**
 * GET /app/desks/go?skill=<slug> — open the desk (sub-agent) that runs a
 * skill, with the skill's starter prompt queued in its chat.
 */
export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("skill") ?? "";
  const skill = getSkill(slug);
  const user = await getRequestUser();
  if (!user) {
    const next = `/app/desks/go${skill ? `?skill=${skill.slug}` : ""}`;
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, req.url));
  }
  // WL-2: only flagship skills deep-link into a desk run.
  if (!skill || !isFlagshipSkill(skill.slug)) {
    const dest = skill ? `/services/${skill.slug}` : "/services";
    return NextResponse.redirect(new URL(dest, req.url));
  }
  if (!isSupabaseConfigured()) return NextResponse.redirect(new URL("/app/desks", req.url));

  const sb = createServiceClient();
  await ensureDefaultDesks(sb, user.id);
  const { data } = await sb
    .from("desks")
    .select("id")
    .eq("user_id", user.id)
    .eq("kind", skill.desk)
    .maybeSingle();
  if (!data) return NextResponse.redirect(new URL("/app/desks", req.url));
  return NextResponse.redirect(new URL(`/app/desks/${data.id}?skill=${skill.slug}`, req.url));
}
