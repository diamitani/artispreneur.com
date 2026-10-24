import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { installTool, listInstallations, uninstallTool } from "@/lib/skills/installations-server";
import { isInstallable } from "@/lib/skills/installations";

export const dynamic = "force-dynamic";

const SETUP_REQUIRED = {
  error: "Tool installs aren't active yet — the workspace table is still being set up.",
  setup_required: true,
} as const;

/**
 * GET    /api/tools/installations           -> the member's installed tools
 * POST   /api/tools/installations { slug }  -> install (arm the workspace)
 * DELETE /api/tools/installations { slug }  -> uninstall
 *
 * Installs are validated against the live catalog: a slug that doesn't
 * resolve to a runnable skill can never be installed.
 */
export async function GET() {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to see your tools." }, { status: 401 });
  if (!isSupabaseConfigured()) return NextResponse.json(SETUP_REQUIRED, { status: 503 });
  const sb = createServiceClient();
  const result = await listInstallations(sb, user.id);
  if (!result.available) return NextResponse.json(SETUP_REQUIRED, { status: 503 });
  return NextResponse.json({
    installs: result.installs.map((i) => ({
      slug: i.skill.slug,
      name: i.skill.name,
      installedAt: i.installedAt,
      lastUsedAt: i.lastUsedAt,
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to add tools to your workspace." }, { status: 401 });
  if (!isSupabaseConfigured()) return NextResponse.json(SETUP_REQUIRED, { status: 503 });
  const slug = await readSlug(req);
  if (!slug || !isInstallable(slug)) {
    return NextResponse.json({ error: "That tool doesn't exist in the Artist Shop." }, { status: 400 });
  }
  const sb = createServiceClient();
  const result = await installTool(sb, user.id, slug);
  if (result === "missing_table") return NextResponse.json(SETUP_REQUIRED, { status: 503 });
  return NextResponse.json({ slug, installed: true, alreadyInstalled: result === "already_installed" });
}

export async function DELETE(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage your tools." }, { status: 401 });
  if (!isSupabaseConfigured()) return NextResponse.json(SETUP_REQUIRED, { status: 503 });
  const slug = await readSlug(req);
  if (!slug) return NextResponse.json({ error: "Missing tool slug." }, { status: 400 });
  const sb = createServiceClient();
  const result = await uninstallTool(sb, user.id, slug);
  if (result === "missing_table") return NextResponse.json(SETUP_REQUIRED, { status: 503 });
  return NextResponse.json({ slug, installed: false });
}

async function readSlug(req: NextRequest): Promise<string> {
  try {
    const body = (await req.json()) as { slug?: unknown };
    return typeof body.slug === "string" ? body.slug.trim() : "";
  } catch {
    return "";
  }
}
