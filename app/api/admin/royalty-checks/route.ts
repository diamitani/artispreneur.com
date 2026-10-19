import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { gateMetrics, sanitizeFindings } from "@/lib/royalty-check/check";
import { CHECK_STATUSES, listChecks, updateCheck, type CheckPatch, type CheckStatus } from "@/lib/royalty-check/server";

/**
 * /api/admin/royalty-checks — the operator's Health Check queue.
 *
 * GET  → { checks, metrics }   every request, newest first, plus the go / no-go gate numbers
 * POST { id, status?, findings?, estimatedGapUsd?, paid?, notes? } → { ok }
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  const checks = await listChecks();
  if (!checks) return NextResponse.json({ checks: [], metrics: null, note: "Storage not configured or migration 030 not applied yet." });
  return NextResponse.json({ checks, metrics: gateMetrics(checks) });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (typeof body.id !== "string" || !UUID_RE.test(body.id)) return NextResponse.json({ error: "Missing request id." }, { status: 400 });

  const patch: CheckPatch = {};
  if (body.status !== undefined) {
    if (!CHECK_STATUSES.includes(body.status as CheckStatus)) return NextResponse.json({ error: "Unknown status." }, { status: 400 });
    patch.status = body.status as CheckStatus;
  }
  if (body.findings !== undefined) patch.findings = sanitizeFindings(body.findings);
  if (body.estimatedGapUsd !== undefined) {
    const n = body.estimatedGapUsd === null || body.estimatedGapUsd === "" ? null : Number(body.estimatedGapUsd);
    if (n !== null && (!Number.isFinite(n) || n < 0 || n > 10_000_000)) return NextResponse.json({ error: "Estimated gap must be a dollar amount." }, { status: 400 });
    patch.estimatedGapUsd = n === null ? null : Math.round(n * 100) / 100;
  }
  if (body.paid !== undefined) patch.paid = body.paid === true;
  if (body.notes !== undefined) patch.notes = typeof body.notes === "string" ? body.notes.slice(0, 4000) : "";

  const ok = await updateCheck(body.id, patch);
  if (!ok) return NextResponse.json({ error: "Could not save. Is migration 030 applied?" }, { status: 503 });
  return NextResponse.json({ ok: true });
}
