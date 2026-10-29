import { NextRequest, NextResponse } from "next/server";
import {
  REFERRAL_COOKIE_MAX_AGE_SECONDS,
  REFERRAL_COOKIE_NAME,
  shouldCaptureReferral,
} from "@/lib/referral";

/**
 * GET /ref/CODE: personal referral link landing.
 * Sets the first touch referral cookie (90 days, only when no cookie is
 * present yet, so later touches never overwrite the first referrer) and
 * redirects to /pricing. Invalid codes simply redirect with no cookie.
 * The referrer is resolved and stored later, at signup attribution and
 * checkout, from this cookie.
 */
export async function GET(req: NextRequest, { params }: { params: { code: string } }) {
  const response = NextResponse.redirect(new URL("/pricing", req.nextUrl.origin));
  const existing = req.cookies.get(REFERRAL_COOKIE_NAME)?.value;
  if (shouldCaptureReferral(existing, params.code)) {
    response.cookies.set(REFERRAL_COOKIE_NAME, params.code, {
      maxAge: REFERRAL_COOKIE_MAX_AGE_SECONDS,
      path: "/",
      sameSite: "lax",
      httpOnly: true,
    });
  }
  return response;
}
