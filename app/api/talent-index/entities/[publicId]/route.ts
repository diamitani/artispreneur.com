import { NextResponse } from "next/server";
import { getTalentProfile, TalentIndexUnavailable } from "@/lib/talent-index/server";
import { assertPublicPayload } from "@/lib/talent-index/privacy";

/** GET /api/talent-index/entities/:publicId: public profile. */
export async function GET(_req: Request, { params }: { params: { publicId: string } }) {
  try {
    const profile = await getTalentProfile(params.publicId);
    if (!profile) return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    assertPublicPayload(profile);
    return NextResponse.json({ profile });
  } catch (error) {
    if (error instanceof TalentIndexUnavailable) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Talent Index profile failed." }, { status: 502 });
  }
}
