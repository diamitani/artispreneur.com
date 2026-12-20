import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { evaluateContactRequest } from "@/lib/talent-index/claim-contact";
import {
  createContactRequest,
  getEntityForClaimOrContact,
  recentContactCounts,
  TalentIndexUnavailable,
} from "@/lib/talent-index/server";

/**
 * POST /api/talent-index/contact: permissioned contact routing.
 * Queues a request for review. This route never sends a message and never
 * returns a private contact value.
 */
export async function POST(req: Request) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to request contact." }, { status: 401 });
  const rate = await checkEndpointRateLimit(user.id, "talent-index-contact");
  if (!rate.allowed) return NextResponse.json({ error: "Too many contact requests. Try again later." }, { status: 429 });

  const body = await req.json().catch(() => null);
  const publicId = typeof body?.publicId === "string" ? body.publicId : "";
  const purpose = typeof body?.purpose === "string" ? body.purpose : "";
  const message = typeof body?.message === "string" ? body.message : "";
  if (!publicId) return NextResponse.json({ error: "publicId is required." }, { status: 422 });

  try {
    const found = await getEntityForClaimOrContact(publicId);
    if (!found) return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    const counts = await recentContactCounts(user.id, found.entity.id);
    const evaluation = evaluateContactRequest({
      senderUserId: user.id,
      entity: found.entity,
      contactPoints: found.contactPoints,
      purpose,
      message,
      recentRequestsFromSender: counts.fromSender,
      recentRequestsToEntity: counts.toEntity,
    });
    if (evaluation.decision === "reject") {
      return NextResponse.json({ error: "Contact request was not accepted.", reasons: evaluation.reasons }, { status: 422 });
    }
    const request = await createContactRequest({
      entityId: found.entity.id,
      senderUserId: user.id,
      purpose,
      message,
      reasons: evaluation.reasons,
    });
    return NextResponse.json(
      { request, note: "Queued for review. Nothing has been sent." },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof TalentIndexUnavailable) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Contact request failed." }, { status: 502 });
  }
}
