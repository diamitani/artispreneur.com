import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import {
  MAX_SUBMISSIONS_PER_USER,
  SubmissionCreateSchema,
  SubmissionUpdateSchema,
  submissionFromRow,
  submissionRowFromInput,
} from "@/lib/submissions";

/**
 * /api/submissions — the artist's submissions tracker (migration 026):
 * festivals, showcases, contests, playlists, grants, sync briefs.
 *
 * GET           list the signed-in artist's submissions
 * POST          add one
 * PATCH ?id=    update one (any subset of fields)
 * DELETE ?id=   remove one
 *
 * Every query is scoped to the signed-in user's id. If migration 026 has not
 * been applied yet, the route answers 503 with a plain message.
 */

const TABLE = "artist_submissions";

async function requireUser() {
  if (!isSupabaseConfigured()) {
    return { error: NextResponse.json({ error: "Submissions are not configured yet." }, { status: 503 }) };
  }
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  const rate = await checkEndpointRateLimit(user.id, "submissions");
  if (!rate.allowed) {
    return {
      error: NextResponse.json(
        { error: `Too many requests. Try again in ${rate.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
      ),
    };
  }
  return { user };
}

function isMissingTable(error: { code?: string } | null): boolean {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

function dbError(error: { code?: string } | null, fallback: string) {
  if (isMissingTable(error)) {
    return NextResponse.json({ error: "Submissions are not set up yet. Please try again soon." }, { status: 503 });
  }
  return NextResponse.json({ error: fallback }, { status: 502 });
}

function idFrom(req: NextRequest): string | null {
  const id = req.nextUrl.searchParams.get("id");
  return id && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

export async function GET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const { data, error } = await createServiceClient()
    .from(TABLE)
    .select("*")
    .eq("user_id", auth.user.id)
    .order("updated_at", { ascending: false })
    .limit(MAX_SUBMISSIONS_PER_USER);
  if (error) return dbError(error, "Could not load your submissions.");
  return NextResponse.json({ submissions: (data ?? []).map(submissionFromRow) });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const parsed = SubmissionCreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Submission is invalid." }, { status: 422 });
  }
  const sb = createServiceClient();
  const { count, error: countError } = await sb
    .from(TABLE)
    .select("id", { count: "exact", head: true })
    .eq("user_id", auth.user.id);
  if (countError) return dbError(countError, "Could not save the submission.");
  if ((count ?? 0) >= MAX_SUBMISSIONS_PER_USER) {
    return NextResponse.json({ error: `You can track up to ${MAX_SUBMISSIONS_PER_USER} submissions.` }, { status: 409 });
  }
  const { data, error } = await sb
    .from(TABLE)
    .insert({ ...submissionRowFromInput(parsed.data), user_id: auth.user.id })
    .select("*")
    .single();
  if (error || !data) return dbError(error, "Could not save the submission.");
  return NextResponse.json({ submission: submissionFromRow(data) }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const id = idFrom(req);
  if (!id) return NextResponse.json({ error: "A valid submission id is required." }, { status: 400 });
  const parsed = SubmissionUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Submission is invalid." }, { status: 422 });
  }
  const changes = submissionRowFromInput(parsed.data);
  if (Object.keys(changes).length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  const { data, error } = await createServiceClient()
    .from(TABLE)
    .update({ ...changes, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .maybeSingle();
  if (error) return dbError(error, "Could not update the submission.");
  if (!data) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  return NextResponse.json({ submission: submissionFromRow(data) });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const id = idFrom(req);
  if (!id) return NextResponse.json({ error: "A valid submission id is required." }, { status: 400 });
  const { error } = await createServiceClient().from(TABLE).delete().eq("id", id).eq("user_id", auth.user.id);
  if (error) return dbError(error, "Could not delete the submission.");
  return NextResponse.json({ ok: true });
}
