import { NextResponse } from "next/server";
import { getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { CREDIT_PACKS, MARGIN, STARTER_CREDITS, creditsToUsd } from "@/lib/credits/pricing";
import { creditsEnabled, ensureGrants, getWallet, recentLedger } from "@/lib/credits/server";

import { COMPUTER_RATE, quoteComputerTask } from "@/lib/computer-use/pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/credits: the signed-in artist's wallet, recent activity and the packs on sale. */
export async function GET() {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const byok = process.env.ARTISPRENEUR_BYOK_ENABLED === "true";
  const base = {
    enabled: creditsEnabled(),
    byokEnabled: byok,
    margin: MARGIN,
    starterCredits: STARTER_CREDITS,
    packs: CREDIT_PACKS,
    computerUse: { available: false, status: "proposed", paidCreditsOnly: true, rate: COMPUTER_RATE, examples: [60,600,1800].map(seconds => quoteComputerTask(seconds)) },
  };
  if (!creditsEnabled() || !isSupabaseConfigured()) return NextResponse.json({ ...base, wallet: null, ledger: [] });
  try {
    await ensureGrants(user.id);
    const [wallet, ledger] = await Promise.all([getWallet(user.id), recentLedger(user.id)]);
    return NextResponse.json({ ...base, wallet: { ...wallet, usd: creditsToUsd(wallet.total) }, ledger });
  } catch {
    return NextResponse.json({ ...base, error: "Your credit balance is unavailable right now." }, { status: 503 });
  }
}
