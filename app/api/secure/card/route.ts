import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { guard, NO_STORE } from "@/lib/royalties/http";
import { startCardSetup } from "@/lib/royalties/cards";

/**
 * POST → { url }: Stripe Checkout (setup mode) to save a card. The number goes
 * to Stripe only. GET → saved card references (brand, last 4).
 */
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const g = await guard("secure-card");
  if (!g.ok) return g.res;
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Payments aren't configured yet." }, { status: 503 });
  try {
    const url = await startCardSetup(stripe, g.sb, g.userId, req.nextUrl.origin, g.email);
    return NextResponse.json({ url }, { headers: NO_STORE });
  } catch {
    console.error("[secure/card] setup session failed");
    return NextResponse.json({ error: "Couldn't start card setup." }, { status: 502 });
  }
}

export async function GET() {
  const g = await guard("secure-card");
  if (!g.ok) return g.res;
  const { data } = await g.sb.from("payment_method_refs").select("id,brand,last4,exp_month,exp_year,created_at").eq("user_id", g.userId).is("deleted_at", null).order("created_at", { ascending: false });
  return NextResponse.json({ cards: data ?? [] }, { headers: NO_STORE });
}
