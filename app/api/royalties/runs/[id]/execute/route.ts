import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { guard, NO_STORE } from "@/lib/royalties/http";
import { executeRun } from "@/lib/royalties/service";

/**
 * Run (or resume) a confirmed plan in the remote browser. Waits up to ~4 min
 * for a Live View handoff inside this request; longer runs belong on the
 * Cloudflare Workflow (see UPDATE-2026-11.md). Returns masked screenshots.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const Body = z.object({ resume_after_pause: z.boolean().optional() }).default({});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await guard("royalty-execute");
  if (!g.ok) return g.res;
  const body = Body.safeParse(await req.json().catch(() => ({})));
  const r = await executeRun(g.sb, g.userId, params.id, { resumeAfterPause: body.success ? body.data.resume_after_pause : false }).catch(() => ({ ok: false as const, status: 502, error: "The browser session failed. Nothing was submitted after the last logged step." }));
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json(
    { result: r.result, screenshots: r.screenshots.map((s) => ({ step: s.step, note: s.note, png_base64: Buffer.from(s.png).toString("base64") })) },
    { headers: NO_STORE },
  );
}
