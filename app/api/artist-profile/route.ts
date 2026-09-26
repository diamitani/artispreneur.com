import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  asIntakeProfile,
  emptyIntakeAnswers,
  isIntakeComplete,
  INTAKE_FIELDS,
  type IntakeAnswers,
  type IntakeProfile,
} from "@/lib/intake";

const ProfileSchema = z.object(
  Object.fromEntries(INTAKE_FIELDS.map((field) => [field, z.string().trim().max(240).optional()])) as Record<
    (typeof INTAKE_FIELDS)[number],
    z.ZodOptional<z.ZodString>
  >,
);

function profileFromInput(input: Record<string, string | undefined>, current: IntakeProfile | null): IntakeProfile | null {
  const answers: IntakeAnswers = {
    ...emptyIntakeAnswers(),
    ...(current ?? {}),
  };
  for (const field of INTAKE_FIELDS) {
    if (typeof input[field] === "string") answers[field] = input[field]!.trim().slice(0, 240);
  }
  if (!isIntakeComplete(answers)) return null;
  return { ...answers, completedAt: new Date().toISOString(), version: 1 };
}

async function requireUser() {
  if (!isSupabaseConfigured()) {
    return { error: NextResponse.json({ error: "Artist profiles are not configured yet." }, { status: 503 }) };
  }
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  return { user };
}

export async function GET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const sb = createServiceClient();
  const { data, error } = await sb.from("profiles").select("intake").eq("user_id", auth.user.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load your artist profile." }, { status: 502 });
  return NextResponse.json({ profile: asIntakeProfile(data?.intake) });
}

export async function PUT(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const parsed = ProfileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Profile fields are invalid." }, { status: 422 });

  const sb = createServiceClient();
  const { data: existing } = await sb.from("profiles").select("intake").eq("user_id", auth.user.id).maybeSingle();
  const profile = profileFromInput(parsed.data, asIntakeProfile(existing?.intake));
  if (!profile) {
    return NextResponse.json({ error: "Artist name, genre, career stage, and primary goal are required." }, { status: 422 });
  }

  const { error } = await sb.from("profiles").upsert(
    { user_id: auth.user.id, email: auth.user.email ?? null, intake: profile, updated_at: new Date().toISOString() },
    { onConflict: "user_id" },
  );
  if (error) return NextResponse.json({ error: "Could not save your artist profile." }, { status: 502 });
  return NextResponse.json({ ok: true, profile });
}
