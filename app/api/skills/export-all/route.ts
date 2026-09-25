import { NextRequest, NextResponse } from "next/server";
import { strToU8, zipSync } from "fflate";
import { getSkills, skillMarkdown } from "@/lib/skills/catalog";
import { getRequestUser } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to export skills." }, { status: 401 });
  }

  const skills = getSkills();
  const root = "artispreneur-skill-catalog";
  const files: Record<string, Uint8Array> = {
    [`${root}/README.md`]: strToU8(
      `# Artispreneur Complete Skill Catalog\n\n` +
      `This archive contains ${skills.length} music business skills formatted in standard SKILL.md.\n\n` +
      `## Compatibility\n` +
      `- Claude Code & Claude Desktop (Projects)\n` +
      `- Cursor / Windsurf / Roo (.agents/skills/)\n` +
      `- Open-Interpreter\n` +
      `- LangChain & AutoGen\n`
    ),
    [`${root}/skills-catalog.json`]: strToU8(JSON.stringify(skills, null, 2)),
  };

  for (const s of skills) {
    files[`${root}/skills/${s.slug}/SKILL.md`] = strToU8(skillMarkdown(s));
  }

  const zip = zipSync(files, { level: 6 });
  return new Response(new Blob([zip as BlobPart], { type: "application/zip" }), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${root}.zip"`,
      "cache-control": "no-store",
    },
  });
}
