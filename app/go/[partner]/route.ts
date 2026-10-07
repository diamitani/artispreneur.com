import { NextRequest, NextResponse } from "next/server";
import { getPartner, isValidJourneyId, resolvePartnerUrl } from "@/lib/official/journey";
import { getStateOffice } from "@/lib/label/state-offices";
import { recordClick } from "@/lib/official/server";

/**
 * GET /go/<partner>?j=<journeyId>
 *
 * Tracked outbound link for the Get Official flow. Logs the click (who we sent where), then
 * redirects. Only ids on our allowlist redirect anywhere, so this can never be an open redirect:
 *   - partner ids from lib/official/journey.ts (IRS, banks, PROs, formation services...)
 *   - "state-XX" for a state's official business-filing office
 * Unknown ids go back to /official.
 */
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { partner: string } }) {
  const id = decodeURIComponent(params.partner || "").slice(0, 40);
  const j = req.nextUrl.searchParams.get("j");
  const journeyId = isValidJourneyId(j) ? j : null;

  let target: string | null = null;
  let step: string | null = null;

  const stateMatch = /^state-([A-Za-z]{2})$/.exec(id);
  if (stateMatch) {
    const office = getStateOffice(stateMatch[1]);
    if (office) {
      target = office.url;
      step = "entity";
    }
  } else {
    const partner = getPartner(id);
    if (partner) {
      target = resolvePartnerUrl(partner);
      step = partner.step;
    }
  }

  if (!target) return NextResponse.redirect(new URL("/official", req.url), 302);

  // Await briefly so serverless doesn't drop the write, but never hold the artist up for long.
  await Promise.race([recordClick(id.toLowerCase(), step, journeyId), new Promise((r) => setTimeout(r, 800))]);

  const res = NextResponse.redirect(target, 302);
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}
