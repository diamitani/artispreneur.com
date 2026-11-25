import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";

/**
 * Agent projects: account-side projects and their chats (stage 2 of the
 * assistant-ui rebuild). One row per project; chats live in the threads
 * jsonb column in the exact shape the client uses.
 */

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
  return NextResponse.json({ error: "Could not reach your projects. Try again in a moment." }, { status: 500 });
}

/** GET /api/projects — the artist's projects with their chats. */
export async function GET() {
  const ctx = await context();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;

  const res = await sb
    .from("agent_projects")
    .select("id, name, description, threads, created_at, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });
  if (res.error) return dbProblem(res.error);

  return NextResponse.json({ projects: (res.data ?? []).map((r) => toClient(r as ProjectRow)) });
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

const CreateSchema = z.object({
  name: z.string().trim().min(1, "Name your project").max(80),
  description: z.string().trim().max(500).optional().default(""),
  // Present when a browser is migrating its saved projects to the account.
  threads: z.array(ThreadSchema).max(100).optional(),
});

/** POST /api/projects — create a project (optionally carrying migrated chats). */
export async function POST(req: NextRequest) {
  const ctx = await context();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;

  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid project" }, { status: 422 });
  }

  const res = await sb
    .from("agent_projects")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      description: parsed.data.description,
      threads: parsed.data.threads ?? [],
      updated_at: new Date().toISOString(),
    })
    .select("id, name, description, threads, created_at, updated_at")
    .single();
  if (res.error) return dbProblem(res.error);

  return NextResponse.json({ project: toClient(res.data as ProjectRow) });
}
