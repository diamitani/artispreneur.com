/**
 * GET    /api/agent-jobs/:id   status, progress and (when done) the result of
 *                              one of the signed-in artist's background jobs
 * DELETE /api/agent-jobs/:id   cancel it
 * The runtime is asked with the artist's own user id, so nobody can read
 * someone else's job.
 */
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { LongRunUnavailableError, selectLongRunBackend } from "@/lib/agent/long-run";

export const dynamic = "force-dynamic";

const JOB_ID = /^job_[a-f0-9]{32}$/;
const noStore = { "Cache-Control": "no-store" };

async function guard(id: string): Promise<{ error: NextResponse } | { user: NonNullable<Awaited<ReturnType<typeof getRequestUser>>>; backend: ReturnType<typeof selectLongRunBackend> }> {
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in to see this job." }, { status: 401, headers: noStore }) };
  if (!JOB_ID.test(id)) return { error: NextResponse.json({ error: "Job not found." }, { status: 404, headers: noStore }) };
  const backend = selectLongRunBackend();
  if (!backend.durable) return { error: NextResponse.json({ error: "Background jobs are not enabled." }, { status: 503, headers: noStore }) };
  return { user, backend };
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const g = await guard(params.id);
  if ("error" in g) return g.error;
  try {
    const status = await g.backend.status(params.id, g.user.id);
    return NextResponse.json(status, { headers: noStore });
  } catch (err) {
    const notFound = err instanceof LongRunUnavailableError && /HTTP 404/.test(err.message);
    return NextResponse.json(
      { error: notFound ? "Job not found." : "The job service didn't answer. Try again in a moment." },
      { status: notFound ? 404 : 502, headers: noStore },
    );
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const g = await guard(params.id);
  if ("error" in g) return g.error;
  try {
    await g.backend.cancel(params.id, g.user.id);
    return new NextResponse(null, { status: 204, headers: noStore });
  } catch {
    return NextResponse.json({ error: "Couldn't cancel the job. Try again in a moment." }, { status: 502, headers: noStore });
  }
}
