import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";

/** One agent project: full read, whole-project save, delete. */

interface ProjectRow {
  id: string;
  name: string;
  description: string;
  threads: unknown;
  created_at: string;
  updated_at: string;
}

function toClient(row: ProjectRow) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    threads: Array.isArray(row.threads) ? row.threads : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function context() {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to use projects." }, { status: 401 });
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Database isn't configured, so projects can't be saved yet.", setup_required: true },
      { status: 503 },
    );
  }
  return { user, sb: createServiceClient() };
}

function dbProblem(err: { code?: string; message?: string } | null): NextResponse | null {
  if (!err) return null;
  const msg = err.message ?? "";
  if (err.code === "42P01" || err.code === "PGRST205" || /relation .* does not exist|could not find the table/i.test(msg)) {
    return NextResponse.json({ error: "Projects aren't set up yet. Try again in a moment.", setup_required: true }, { status: 503 });
  }
  return NextResponse.json({ error: "Could not reach your project. Try again in a moment." }, { status: 500 });
}

type Params = { params: Promise<{ id: string }> };

/** GET /api/projects/[id] — the full project including its chats. */
export async function GET(_req: NextRequest, { params }: Params) {
  const ctx = await context();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  const { id } = await params;

  const res = await sb
    .from("agent_projects")
    .select("id, name, description, threads, created_at, updated_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (res.error) return dbProblem(res.error);
  if (!res.data) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  return NextResponse.json({ project: toClient(res.data as ProjectRow) });
}

const MessageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().max(200_000),
});

const ThreadSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().max(200),
  messages: z.array(MessageSchema).max(500),
  updatedAt: z.string().max(40),
});

const SaveSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  threads: z.array(ThreadSchema).max(100).optional(),
});

/** PUT /api/projects/[id] — save the project (debounced whole-project writes from the chat). */
export async function PUT(req: NextRequest, { params }: Params) {
  const ctx = await context();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  const { id } = await params;

  const parsed = SaveSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid project" }, { status: 422 });
  }

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.name !== undefined) patch.name = parsed.data.name;
  if (parsed.data.description !== undefined) patch.description = parsed.data.description;
  if (parsed.data.threads !== undefined) patch.threads = parsed.data.threads;

  const res = await sb
    .from("agent_projects")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, name, description, threads, created_at, updated_at")
    .maybeSingle();
  if (res.error) return dbProblem(res.error);
  if (!res.data) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  return NextResponse.json({ project: toClient(res.data as ProjectRow) });
}

/** DELETE /api/projects/[id] — delete the project and its chats. */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const ctx = await context();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;
  const { id } = await params;

  const res = await sb.from("agent_projects").delete().eq("id", id).eq("user_id", user.id).select("id");
  if (res.error) return dbProblem(res.error);

  return NextResponse.json({ deleted: (res.data ?? []).length > 0 });
}
