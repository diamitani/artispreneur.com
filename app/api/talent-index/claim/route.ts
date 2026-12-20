import { NextResponse } from "next/server";
import { ListingError, submitClaim } from "@/lib/artist-listings";
import { getRequestUser } from "@/lib/supabase/server";
import {
  evaluateClaimEvidence,
  validateCorrection,
  type ClaimEvidence,
} from "@/lib/talent-index/claim-contact";
import {
  createClaimRequest,
  createCorrectionRequest,
  getArtistListingSlugForEntity,
  getEntityForClaimOrContact,
  markEntityClaimed,
  TalentIndexUnavailable,
} from "@/lib/talent-index/server";

/**
 * POST /api/talent-index/claim: claim or correction request.
 * Corrections and non-artist claims create pending review records. Entities
 * linked to an existing artist listing delegate to the established artist
 * claim flow so ownership cannot diverge between the two surfaces. No
 * message is sent by this route.
 */
export async function POST(req: Request) {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to claim a profile." },
      { status: 401 },
    );
  }
  const body = await req.json().catch(() => null);
  const publicId = typeof body?.publicId === "string" ? body.publicId : "";
  if (!publicId) {
    return NextResponse.json({ error: "publicId is required." }, { status: 422 });
  }

  const correction = body?.correction;
  if (correction) {
    const problem = validateCorrection(
      String(correction.field ?? ""),
      correction.value,
    );
    if (problem) {
      return NextResponse.json({ error: problem }, { status: 422 });
    }
  }

  try {
    const found = await getEntityForClaimOrContact(publicId);
    if (!found) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    if (correction) {
      const request = await createCorrectionRequest({
        entityId: found.entity.id,
        userId: user.id,
        fieldName: String(correction.field),
        proposedValue: correction.value,
      });
      return NextResponse.json(
        {
          request,
          note: "Correction pending review. Nothing has been published or sent.",
        },
        { status: 201 },
      );
    }

    const evidence = Array.isArray(body?.evidence)
      ? (body.evidence as ClaimEvidence[])
      : [];
    const message =
      typeof body?.message === "string" ? body.message.slice(0, 2000) : "";

    if (found.entity.artistListingId) {
      const slug = await getArtistListingSlugForEntity(
        found.entity.artistListingId,
      );
      if (!slug) {
        return NextResponse.json(
          { error: "Linked artist page not found." },
          { status: 404 },
        );
      }
      const delegatedMessage =
        message ||
        (evidence.length > 0
          ? `Talent Index claim evidence: ${evidence.join(", ")}`
          : "");
      const result = await submitClaim(
        { id: user.id, email: user.email ?? undefined },
        slug,
        delegatedMessage,
      );
      if (result.outcome === "claimed") {
        await markEntityClaimed({ entityId: found.entity.id, userId: user.id });
      }
      return NextResponse.json(
        {
          request: { status: result.outcome, slug: result.outcome === "claimed" ? result.slug : slug },
          decision: result.outcome,
          note:
            result.outcome === "claimed"
              ? "Artist page claimed through the existing verified-email flow."
              : "Claim pending review in the existing artist claim queue. Nothing has been sent.",
        },
        { status: result.outcome === "claimed" ? 200 : 201 },
      );
    }

    const evaluation = evaluateClaimEvidence({
      claimantEmail: user.email ?? null,
      entity: found.entity,
      contactPoints: found.contactPoints,
      evidence,
    });
    if (evaluation.decision === "reject") {
      return NextResponse.json(
        { error: "Claim evidence was not accepted.", reasons: evaluation.reasons },
        { status: 422 },
      );
    }
    const request = await createClaimRequest({
      entityId: found.entity.id,
      userId: user.id,
      claimantEmail: user.email ?? null,
      evidence,
      message: message || null,
      decision: evaluation.decision,
      reasons: evaluation.reasons,
    });
    return NextResponse.json(
      {
        request,
        decision: evaluation.decision,
        reasons: evaluation.reasons,
        note: "Pending review. Nothing has been published or sent.",
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof TalentIndexUnavailable) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof ListingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return NextResponse.json(
        { error: "You already have a pending claim for this profile." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Claim request failed." }, { status: 502 });
  }
}
