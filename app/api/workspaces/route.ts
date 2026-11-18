import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  CreateWorkspaceSchema,
  UpdateWorkspaceSchema,
  getActiveWorkspace,
  loadUserWorkspaces,
  saveUserWorkspaces,
  type WorkspaceProfile,
} from "@/lib/rostr/workspaces";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

async function requireAuth() {
  if (!isSupabaseConfigured()) {
    return { error: NextResponse.json({ error: "Workspace storage is not configured." }, { status: 503 }) };
  }
  const user = await getRequestUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  }
  return { user, sb: createServiceClient() };
}

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const bundle = await loadUserWorkspaces(auth.sb, auth.user.id);
    const active = getActiveWorkspace(bundle);
    return NextResponse.json({
      userId: auth.user.id,
      activeWorkspaceId: bundle.activeWorkspaceId,
      activeWorkspace: active,
      workspaces: bundle.workspaces,
      revision: bundle.revision,
    });
  } catch {
    return NextResponse.json({ error: "Could not load workspaces." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const rate = await checkEndpointRateLimit(auth.user.id, "services-run");
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = CreateWorkspaceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid workspace details.", details: parsed.error.flatten().fieldErrors }, { status: 422 });
  }

  const bundle = await loadUserWorkspaces(auth.sb, auth.user.id);
  if (bundle.workspaces.length >= 25) {
    return NextResponse.json({ error: "Workspace limit reached (25 per account)." }, { status: 409 });
  }

  const now = new Date().toISOString();
  const baseSlug = parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32) || "workspace";
  const newWorkspace: WorkspaceProfile = {
    id: `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`,
    name: parsed.data.name,
    mode: parsed.data.mode,
    artistName: parsed.data.artistName,
    rosterSeats: parsed.data.mode === "enterprise" ? Math.max(2, parsed.data.rosterSeats) : 1,
    rosterArtists: parsed.data.rosterArtists,
    activeSkills: getActiveWorkspace(bundle).activeSkills,
    tasks: [],
    createdAt: now,
    updatedAt: now,
  };

  const saved = await saveUserWorkspaces(auth.sb, auth.user.id, {
    ...bundle,
    activeWorkspaceId: newWorkspace.id,
    workspaces: [newWorkspace, ...bundle.workspaces],
  });

  if (!saved.ok) {
    return NextResponse.json({ error: saved.error }, { status: saved.status });
  }

  return NextResponse.json(
    {
      ok: true,
      workspace: newWorkspace,
      activeWorkspaceId: saved.bundle.activeWorkspaceId,
      workspaces: saved.bundle.workspaces,
      revision: saved.bundle.revision,
    },
    { status: 201 },
  );
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = UpdateWorkspaceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid workspace update.", details: parsed.error.flatten().fieldErrors }, { status: 422 });
  }

  const bundle = await loadUserWorkspaces(auth.sb, auth.user.id);
  const exists = bundle.workspaces.some((w) => w.id === parsed.data.workspaceId);
  if (!exists) {
    return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  }

  const now = new Date().toISOString();
  const nextWorkspaces = bundle.workspaces.map((w) => {
    if (w.id !== parsed.data.workspaceId) return w;
    return {
      ...w,
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.mode !== undefined ? { mode: parsed.data.mode } : {}),
      ...(parsed.data.artistName !== undefined ? { artistName: parsed.data.artistName } : {}),
      ...(parsed.data.rosterSeats !== undefined ? { rosterSeats: parsed.data.rosterSeats } : {}),
      ...(parsed.data.rosterArtists !== undefined ? { rosterArtists: parsed.data.rosterArtists } : {}),
      ...(parsed.data.tasks !== undefined ? { tasks: parsed.data.tasks } : {}),
      updatedAt: now,
    };
  });

  const saved = await saveUserWorkspaces(auth.sb, auth.user.id, {
    ...bundle,
    activeWorkspaceId: parsed.data.setActive ? parsed.data.workspaceId : bundle.activeWorkspaceId,
    workspaces: nextWorkspaces,
  });

  if (!saved.ok) {
    return NextResponse.json({ error: saved.error }, { status: saved.status });
  }

  return NextResponse.json({
    ok: true,
    activeWorkspaceId: saved.bundle.activeWorkspaceId,
    activeWorkspace: getActiveWorkspace(saved.bundle),
    workspaces: saved.bundle.workspaces,
    revision: saved.bundle.revision,
  });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const workspaceId = req.nextUrl.searchParams.get("workspaceId");
  if (!workspaceId) {
    return NextResponse.json({ error: "workspaceId query param is required." }, { status: 400 });
  }

  const bundle = await loadUserWorkspaces(auth.sb, auth.user.id);
  if (bundle.workspaces.length <= 1) {
    return NextResponse.json({ error: "You must keep at least one workspace." }, { status: 409 });
  }

  const remaining = bundle.workspaces.filter((w) => w.id !== workspaceId);
  if (remaining.length === bundle.workspaces.length) {
    return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  }

  const nextActive = bundle.activeWorkspaceId === workspaceId ? remaining[0].id : bundle.activeWorkspaceId;
  const saved = await saveUserWorkspaces(auth.sb, auth.user.id, {
    ...bundle,
    activeWorkspaceId: nextActive,
    workspaces: remaining,
  });

  if (!saved.ok) {
    return NextResponse.json({ error: saved.error }, { status: saved.status });
  }

  return NextResponse.json({
    ok: true,
    activeWorkspaceId: saved.bundle.activeWorkspaceId,
    workspaces: saved.bundle.workspaces,
  });
}
