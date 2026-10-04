/**
 * GET  /api/admin/artist-claims            — pending claim requests
 * POST /api/admin/artist-claims { id, approve } — approve or reject one
 * Auth: admin role (lib/admin.ts).
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { decideClaim, ListingError, listPendingClaims } from "@/lib/artist-listings";

export async function GET() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  try {
    return NextResponse.json({ claims: await listPendingClaims() });
  } catch (error) {
    const status = error instanceof ListingError ? error.status : 502;
    return NextResponse.json({ error: error instanceof ListingError ? error.message : "Could not load claims." }, { status });
  }
}

export async function POST(req: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  const body = (await req.json().catch(() => null)) as { id?: unknown; approve?: unknown } | null;
  if (!body || typeof body.id !== "string" || typeof body.approve !== "boolean") {
    return NextResponse.json({ error: "Invalid request." }, { status: 422 });
  }
  try {
    await decideClaim(body.id, body.approve);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ListingError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Could not update that claim." }, { status: 502 });
  }
}
