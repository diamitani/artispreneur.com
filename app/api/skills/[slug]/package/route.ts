import { NextRequest, NextResponse } from "next/server";
import { getSkill } from "@/lib/skills/catalog";

/**
 * GET /api/skills/[slug]/package — kept for old links. Skill packages are now
 * paid downloads (lib/downloads): free for All-Access, otherwise bought once.
 * /api/downloads/skill:<slug> applies the access rule and builds the zip.
 */
export async function GET(req: NextRequest, { params }: { params: { slug: string } }) {
  const skill = getSkill(params.slug);
  if (!skill) return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  return NextResponse.redirect(new URL(`/api/downloads/${encodeURIComponent(`skill:${skill.slug}`)}`, req.url));
}
