import { NextRequest, NextResponse } from "next/server";
import { strToU8, zipSync } from "fflate";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { getSkill, skillMarkdown } from "@/lib/skills/catalog";
import { getSkillAccessMap } from "@/lib/skills/access";

/**
 * GET /api/skills/[slug]/package — download a skill as a portable package:
 * a Claude Code plugin (.claude-plugin/plugin.json + skills/<slug>/SKILL.md)
 * whose SKILL.md also works as instructions in other AI harnesses.
 * Owners and subscribers only; free previews run on-platform.
 */
export async function GET(req: NextRequest, { params }: { params: { slug: string } }) {
  const skill = getSkill(params.slug);
  if (!skill) return NextResponse.json({ error: "Skill not found" }, { status: 404 });

  const back = new URL(`/services/${skill.slug}`, req.url);
  const user = await getRequestUser();
  if (!user) return NextResponse.redirect(new URL(`/login?next=/services/${skill.slug}`, req.url));
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Database isn't configured." }, { status: 503 });

  const access = (await getSkillAccessMap(createServiceClient(), user.id))[skill.slug];
  if (access !== "owned" && access !== "subscription") {
    back.searchParams.set("locked", "download");
    return NextResponse.redirect(back);
  }

  const root = `artispreneur-${skill.slug}`;
  const files: Record<string, Uint8Array> = {
    [`${root}/.claude-plugin/plugin.json`]: strToU8(
      JSON.stringify(
        {
          name: `artispreneur-${skill.slug}`,
          version: "1.0.0",
          description: `${skill.name} — ${skill.tagline}`,
          author: { name: "Artispreneur" },
          homepage: `https://artispreneur.com/services/${skill.slug}`,
          license: "Licensed to the purchasing artist for personal use",
        },
        null,
        2,
      ),
    ),
    [`${root}/skills/${skill.slug}/SKILL.md`]: strToU8(skillMarkdown(skill)),
    [`${root}/README.md`]: strToU8(
      `# ${skill.name} — Artispreneur skill package\n\n${skill.blurb}\n\n` +
        "## Use it in Claude Code\n\nCopy `skills/" + skill.slug + "` into `~/.claude/skills/` (or your project's `.claude/skills/`), " +
        "or install this folder as a plugin. Then ask Claude to " + skill.name.toLowerCase() + ".\n\n" +
        "## Use it anywhere else\n\nPaste the contents of `SKILL.md` into your AI tool's custom instructions or project knowledge.\n\n" +
        "## Run it with the full Artispreneur agent\n\nhttps://artispreneur.com/services/" + skill.slug + "\n",
    ),
  };
  const zip = zipSync(files, { level: 6 });
  return new Response(new Blob([zip as BlobPart], { type: "application/zip" }), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${root}.zip"`,
      "cache-control": "no-store",
    },
  });
}
