import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { getSkills } from "@/lib/skills/catalog";
import { DESKS, DESK_KINDS } from "@/lib/desks/config";

/** GET /api/skills/list — picker metadata for the composer's + menu. */
export async function GET() {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  return NextResponse.json({
    specialists: DESK_KINDS.map((kind) => ({
      kind,
      name: DESKS[kind].name,
      tagline: DESKS[kind].tagline,
    })),
    skills: getSkills().map((s) => ({
      slug: s.slug,
      name: s.name,
      tagline: s.tagline,
      category: s.category,
      minutes: s.minutes,
    })),
  });
}
