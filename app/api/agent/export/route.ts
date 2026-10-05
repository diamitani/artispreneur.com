import { NextRequest, NextResponse } from "next/server";
import { strToU8, zipSync } from "fflate";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { buildAgentPackage } from "@/lib/agent/portability";
import { DESKS, DESK_KINDS, type DeskKind } from "@/lib/desks/config";
import { isUuid } from "@/lib/desks/server";

export async function GET(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to export your agents." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const deskId = searchParams.get("deskId");
  const format = searchParams.get("format") || "json";

  let agentName = "Home Base Agent";
  let tagline: string | null = DESKS.main.tagline;
  let kind = "main";
  let baseKind: DeskKind = "main";

  if (deskId && isUuid(deskId) && isSupabaseConfigured()) {
    const sb = createServiceClient();
    const { data: desk } = await sb
      .from("desks")
      .select("id, name, tagline, kind, base_kind")
      .eq("id", deskId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (desk) {
      agentName = desk.name;
      tagline = desk.tagline;
      kind = desk.kind;
      baseKind = (desk.base_kind as DeskKind) || "main";
    }
  } else if (deskId && deskId in DESKS) {
    const k = deskId as DeskKind;
    agentName = DESKS[k].name;
    tagline = DESKS[k].tagline;
    kind = k;
    baseKind = k;
  }

  const pkg = buildAgentPackage({
    deskId: deskId || undefined,
    name: agentName,
    tagline,
    kind,
    baseKind,
  });

  const fileBase = `artispreneur-agent-${kind}`;

  if (format === "zip") {
    const files: Record<string, Uint8Array> = {
      [`${fileBase}/agent.json`]: strToU8(JSON.stringify(pkg, null, 2)),
      [`${fileBase}/SYSTEM_PROMPT.md`]: strToU8(pkg.agent.systemPrompt),
      [`${fileBase}/README.md`]: strToU8(
        `# ${pkg.agent.name} — Portable Agent Package\n\n` +
        `**Department:** ${pkg.agent.baseKind.toUpperCase()}\n` +
        `**Tagline:** ${pkg.agent.tagline}\n\n` +
        `## Quick Setup:\n\n` +
        `### Claude Projects\n` +
        `${pkg.instructions?.claude || ""}\n\n` +
        `### Cursor / Windsurf\n` +
        `${pkg.instructions?.cursor || ""}\n\n` +
        `### Open-Interpreter\n` +
        `${pkg.instructions?.openInterpreter || ""}\n`
      ),
    };

    // Add individual playbooks
    for (const pb of pkg.playbooks) {
      files[`${fileBase}/skills/${pb.slug}/SKILL.md`] = strToU8(
        `---\nname: "${pb.name}"\nslug: "${pb.slug}"\ndepartment: "${pb.department}"\n---\n\n${pb.instructions}`
      );
    }

    const zip = zipSync(files, { level: 6 });
    return new Response(new Blob([zip as BlobPart], { type: "application/zip" }), {
      headers: {
        "content-type": "application/zip",
        "content-disposition": `attachment; filename="${fileBase}.zip"`,
        "cache-control": "no-store",
      },
    });
  }

  return new NextResponse(JSON.stringify(pkg, null, 2), {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="${fileBase}.json"`,
      "cache-control": "no-store",
    },
  });
}
