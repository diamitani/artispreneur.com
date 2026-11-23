import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  RegisterSkillSchema,
  ToggleSkillSchema,
  listCatalogSkillsReadOnly,
  listWorkspaceRuntimeSkills,
  registerCustomSkill,
  setSkillActivation,
} from "@/lib/rostr/runtime-skills";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get("workspaceId") || undefined;
  const user = isSupabaseConfigured() ? await getRequestUser().catch(() => null) : null;

  if (!user) {
    const skills = listCatalogSkillsReadOnly();
    return NextResponse.json({
      authenticated: false,
      workspaceId: null,
      total: skills.length,
      activeCount: skills.filter((s) => s.active).length,
      skills,
    });
  }

  try {
    const sb = createServiceClient();
    const res = await listWorkspaceRuntimeSkills(sb, user.id, workspaceId);
    return NextResponse.json({
      authenticated: true,
      workspaceId: res.workspaceId,
      total: res.skills.length,
      activeCount: res.skills.filter((s) => s.active).length,
      skills: res.skills,
    });
  } catch {
    return NextResponse.json({ error: "Could not load music business skills." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Storage is not configured." }, { status: 503 });
  }
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required to register skills." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = RegisterSkillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid skill definition.", details: parsed.error.flatten().fieldErrors }, { status: 422 });
  }

  const result = await registerCustomSkill(createServiceClient(), user.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ ok: true, skill: result.skill }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Storage is not configured." }, { status: 503 });
  }
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required to activate skills." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = ToggleSkillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid activation payload." }, { status: 422 });
  }

  const result = await setSkillActivation(createServiceClient(), user.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    ok: true,
    activeSkills: result.activeSkills,
    skill: result.skill,
  });
}
