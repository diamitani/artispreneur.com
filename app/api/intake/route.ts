import { NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  answersFromWizard,
  asIntakeProfile,
  emptyIntakeAnswers,
  isIntakeComplete,
  type IntakeAnswers,
  type IntakeProfile,
  INTAKE_FIELDS,
} from "@/lib/intake";

/**
 * GET /api/intake — current user's saved intake (or empty).
 * POST /api/intake — save questionnaire answers to profiles.intake.
 *
 * Without Supabase / migration 013 the POST still returns 202 with
 * `stored: false` so the client can keep localStorage as fallback.
 */

function coerceBody(body: Record<string, unknown>): IntakeAnswers | null {
  if (Array.isArray(body.answers)) {
    return answersFromWizard(body.answers as string[]);
  }
  const answers = emptyIntakeAnswers();
  let any = false;
  for (const k of INTAKE_FIELDS) {
    const v = body[k];
    if (typeof v === "string" && v.trim()) {
      answers[k] = v.trim().slice(0, 240);
      any = true;
    }
  }
  return any ? answers : null;
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ intake: null, configured: false });
  }
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required", signin: "/login" }, { status: 401 });
  }
  try {
    const sb = createServiceClient();
    const { data, error } = await sb
      .from("profiles")
      .select("intake")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) {
      return NextResponse.json({ intake: null, configured: true, stored: false });
    }
    return NextResponse.json({
      intake: asIntakeProfile(data?.intake) ?? data?.intake ?? null,
      configured: true,
      complete: isIntakeComplete(asIntakeProfile(data?.intake) ?? undefined),
    });
  } catch {
    return NextResponse.json({ intake: null, configured: true, stored: false });
  }
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const answers = coerceBody(body);
  if (!answers || !isIntakeComplete(answers)) {
    return NextResponse.json(
      {
        error: "All intake fields are required.",
        fields: INTAKE_FIELDS,
      },
      { status: 400 },
    );
  }

  const profile: IntakeProfile = {
    ...answers,
    completedAt: new Date().toISOString(),
    version: 1,
  };

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        ok: true,
        stored: false,
        intake: profile,
        message: "Saved locally only — Supabase not configured.",
      },
      { status: 202 },
    );
  }

  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json(
      {
        ok: true,
        stored: false,
        intake: profile,
        message: "Sign in to sync intake to your Workspace profile.",
        signin: "/login?next=/intake",
      },
      { status: 202 },
    );
  }

  try {
    const sb = createServiceClient();
    const { error } = await sb.from("profiles").upsert(
      {
        user_id: user.id,
        email: user.email ?? null,
        intake: profile,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) {
      console.info("[api/intake] upsert skipped:", error.message);
      return NextResponse.json(
        {
          ok: true,
          stored: false,
          intake: profile,
          message: "Profile column may be missing (apply migration 013). Client should keep localStorage.",
        },
        { status: 202 },
      );
    }
    return NextResponse.json({ ok: true, stored: true, intake: profile });
  } catch (err) {
    console.info("[api/intake] persist unavailable:", err);
    return NextResponse.json(
      { ok: true, stored: false, intake: profile },
      { status: 202 },
    );
  }
}
