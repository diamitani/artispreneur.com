import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { guard } from "@/lib/royalties/http";
import { completeCardSetup } from "@/lib/royalties/cards";

/** Return URL from Stripe Checkout (setup mode): saves the pm_ reference for the signed-in owner. */
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const g = await guard("secure-card");
  if (!g.ok) return g.res;
  const stripe = getStripe();
  const sessionId = req.nextUrl.searchParams.get("session_id") ?? "";
  const back = new URL("/app/royalties", req.nextUrl.origin);
  if (!stripe || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    back.searchParams.set("card", "error");
    return NextResponse.redirect(back);
  }
  const r = await completeCardSetup(stripe, g.sb, g.userId, sessionId).catch(() => ({ ok: false as const }));
  back.searchParams.set("card", r.ok ? "saved" : "error");
  return NextResponse.redirect(back);
}
