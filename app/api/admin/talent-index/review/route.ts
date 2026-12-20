import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getRequestUser } from "@/lib/supabase/server";
import { buildScorecard } from "@/lib/talent-index/scorecard";
import { emptyStore } from "@/lib/talent-index/import-pipeline";
import {
  adminReviewQueue,
  decideMatchCandidate,
  TalentIndexUnavailable,
} from "@/lib/talent-index/server";

/** GET /api/admin/talent-index/review: match, claim, contact queues + scorecard. */
export async function GET() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  try {
    const queue = await adminReviewQueue();
    const store = emptyStore();
    store.entities = queue.publicEntities;
    store.identifiers = Array.from(new Set(queue.externalIdentifierEntityIds)).map(
      (entityId) => ({
        entityId,
        scheme: "aggregate",
        value: "",
        normalizedValue: "",
        url: null,
        confidence: 1,
        verifiedAt: null,
      }),
    );
    return NextResponse.json({
      matchCandidates: queue.matchCandidates,
      claimRequests: queue.claimRequests,
      correctionRequests: queue.correctionRequests,
      contactRequests: queue.contactRequests,
      counts: queue.counts,
      scorecard: buildScorecard(store, new Date(), {
        pendingReviewCandidates: queue.counts.pendingReviewCandidates,
        sourceRecords: queue.counts.sourceRecords,
        contactPointsStored: queue.counts.contactPoints,
      }),
    });
  } catch (error) {
    if (error instanceof TalentIndexUnavailable) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Admin review queue failed." }, { status: 502 });
  }
}

/** POST /api/admin/talent-index/review: decide a match candidate. */
export async function POST(req: Request) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  const user = await getRequestUser();
  const body = await req.json().catch(() => null);
  const candidateId = typeof body?.candidateId === "string" ? body.candidateId : "";
  const decision = body?.decision;
  if (!candidateId || !["merge", "separate", "needs_info"].includes(decision)) {
    return NextResponse.json({ error: "candidateId and a valid decision are required." }, { status: 422 });
  }
  try {
    const updated = await decideMatchCandidate({
      candidateId,
      decision,
      decidedBy: user?.id ?? "admin",
    });
    if (!updated) return NextResponse.json({ error: "Candidate not found." }, { status: 404 });
    return NextResponse.json({ candidate: updated });
  } catch (error) {
    if (error instanceof TalentIndexUnavailable) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Match decision failed." }, { status: 502 });
  }
}
